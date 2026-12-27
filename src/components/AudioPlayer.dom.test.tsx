// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { loadTracksCatalog, type Track } from "../data/tracks.schema";
import { Desktop } from "./Desktop";

const PREVIEW_URL = "https://example.com/preview";

/** jsdom no reproduce audio: este doble emite los eventos cuando se le pide. */
class FakeAudio extends EventTarget {
  static created: FakeAudio[] = [];
  currentTime = 0;
  duration = NaN;
  src: string | null;
  play = vi.fn(() => {
    this.emit("play");
    return Promise.resolve();
  });
  pause = vi.fn(() => this.emit("pause"));
  load = vi.fn();

  constructor(url: string) {
    super();
    this.src = url;
    FakeAudio.created.push(this);
  }

  removeAttribute() {
    this.src = null;
  }

  emit(type: string) {
    this.dispatchEvent(new Event(type));
  }
}

let root: Root;
let container: HTMLElement;

/** Pistas 1 y 2 con preview; el resto como en el catálogo real, sin ella. */
const tracks: Track[] = loadTracksCatalog().map((track, i) =>
  i < 2 ? { ...track, audio: { ...track.audio, previewUrl: PREVIEW_URL } } : track,
);

function render(catalog: Track[] | null = tracks) {
  act(() =>
    root.render(<Desktop tracks={catalog} cleanMode={false} onToggleCleanMode={() => {}} />),
  );
}

function control(name: string): HTMLButtonElement {
  const found = container.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);
  if (!found) throw new Error(`No hay ningún control "${name}"`);
  return found;
}

function activate(name: string) {
  act(() => {
    control(name).focus();
    control(name).click();
  });
}

const isDisabled = (name: string) => control(name).getAttribute("aria-disabled") === "true";
const audio = () => FakeAudio.created.at(-1)!;
const emit = (type: string) => act(() => audio().emit(type));
const telemetry = () => container.querySelector("[aria-live]")!.textContent;
const iframe = () => container.querySelector("iframe");
const alerts = () =>
  [...container.querySelectorAll('[role="status"]')].map((element) => element.textContent).join("");
const links = () => [...container.querySelectorAll<HTMLAnchorElement>("aside a")];

function openTrack(order: number) {
  for (let i = 0; i < order; i++) activate("Siguiente");
}

function startPlaying() {
  render();
  openTrack(1);
  activate("Reproducir");
  emit("playing");
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: false }));
  vi.useFakeTimers();
  FakeAudio.created = [];
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("sin preview (previewUrl: null)", () => {
  test("cualquiera de las 17 pistas reales muestra su enlace y solo carga el embed al pedirlo", () => {
    const real = loadTracksCatalog();
    render(real);
    for (const track of real) {
      activate("Siguiente");
      expect(telemetry()).toContain(track.title);
      expect(telemetry()).toContain("Embed disponible");
      expect(iframe()).toBeNull();
      expect(isDisabled("Detener")).toBe(true);
      expect(links().map((link) => link.href)).toEqual([track.audio.externalLinks[0]!.url]);
      expect(alerts()).toBe("");

      activate("Ver embed");
      expect(iframe()?.src).toBe(track.audio.spotifyEmbedUrl);
      expect(telemetry()).toContain("Embed oficial");
      expect(document.activeElement).toBe(control("Ver embed"));
    }
    expect(FakeAudio.created).toHaveLength(0);
  });

  test("sin embed quedan los enlaces y la telemetría lo indica", () => {
    render(
      tracks.map((track) => ({
        ...track,
        audio: { ...track.audio, previewUrl: null, spotifyEmbedUrl: null },
      })),
    );
    openTrack(1);
    expect(iframe()).toBeNull();
    expect(telemetry()).toContain("Enlaces externos");
    expect(isDisabled("Ver embed")).toBe(true);
    expect(links()).toHaveLength(1);
    act(() => vi.advanceTimersByTime(60_000));
    expect(alerts()).toBe("");
  });

  test("detener cierra el embed y se puede volver a abrir", () => {
    render();
    openTrack(3);
    activate("Ver embed");
    activate("Detener");
    expect(iframe()).toBeNull();
    expect(telemetry()).toContain("En espera");
    activate("Ver embed");
    expect(iframe()).not.toBeNull();
  });
});

describe("fallo del embed", () => {
  test("si no responde pasa a error con aviso, enlace y reintento", () => {
    render();
    openTrack(3);
    activate("Ver embed");
    act(() => vi.advanceTimersByTime(20_000));
    expect(telemetry()).toContain("Error de audio");
    expect(alerts()).toContain("El embed oficial no responde");
    expect(iframe()).toBeNull();
    expect(links()).toHaveLength(1);

    activate("Ver embed");
    expect(iframe()).not.toBeNull();
    expect(alerts()).toBe("");
  });

  test("una carga lenta no cuenta como fallo", () => {
    render();
    openTrack(3);
    activate("Ver embed");
    act(() => vi.advanceTimersByTime(19_000));
    expect(iframe()).not.toBeNull();
    expect(alerts()).toBe("");
  });

  test("si responde no hay error, y su mensaje no inicia la reproducción", () => {
    render();
    openTrack(3);
    activate("Ver embed");
    const source = iframe()!.contentWindow;
    act(() => window.dispatchEvent(new MessageEvent("message", { source })));
    act(() => vi.advanceTimersByTime(60_000));
    expect(telemetry()).toContain("Embed oficial");
    expect(alerts()).toBe("");
  });

  test("los mensajes de otras ventanas no cuentan como respuesta", () => {
    render();
    openTrack(3);
    activate("Ver embed");
    act(() => window.dispatchEvent(new MessageEvent("message", { source: window })));
    act(() => vi.advanceTimersByTime(20_000));
    expect(telemetry()).toContain("Error de audio");
  });

  test("tras un error se puede pasar a otra pista", () => {
    render();
    openTrack(3);
    activate("Ver embed");
    act(() => vi.advanceTimersByTime(20_000));
    activate("Siguiente");
    expect(telemetry()).toContain("R.I.P. SCREW");
    expect(alerts()).toBe("");
    expect(telemetry()).toContain("Embed disponible");
  });
});

describe("con preview", () => {
  test("elegir la pista no reproduce ni descarga nada", () => {
    render();
    openTrack(1);
    expect(FakeAudio.created).toHaveLength(0);
    expect(iframe()).toBeNull();
    expect(telemetry()).toContain("En espera");
  });

  test("reproducir, pausar, reanudar y terminar", () => {
    render();
    openTrack(1);
    activate("Reproducir");
    expect(audio().src).toBe(PREVIEW_URL);
    expect(telemetry()).toContain("Cargando preview");
    emit("playing");
    expect(telemetry()).toContain("Reproduciendo");

    activate("Pausar");
    expect(telemetry()).toContain("En pausa");
    expect(document.activeElement).toBe(control("Reproducir"));

    activate("Reproducir");
    emit("playing");
    expect(FakeAudio.created).toHaveLength(1);
    expect(telemetry()).toContain("Reproduciendo");

    emit("ended");
    expect(telemetry()).toContain("En espera");
  });

  test("abrir el embed detiene la preview, y reproducir cierra el embed", () => {
    startPlaying();
    activate("Ver embed");
    expect(audio().src).toBeNull();
    expect(iframe()).not.toBeNull();
    activate("Reproducir");
    expect(iframe()).toBeNull();
    expect(telemetry()).toContain("Cargando preview");
  });

  test("muestra el tiempo transcurrido", () => {
    startPlaying();
    audio().currentTime = 5.4;
    emit("timeupdate");
    expect(container.textContent).toContain("0:05 / -:--");
    audio().duration = 30;
    emit("timeupdate");
    expect(container.textContent).toContain("0:05 / 0:30");
  });

  test("cambiar de pista limpia el audio antes de actualizar la telemetría", () => {
    startPlaying();
    const previous = audio();
    const seen: (string | null)[] = [];
    previous.load.mockImplementation(() => seen.push(telemetry()));

    activate("Siguiente");
    expect(seen).toHaveLength(1);
    expect(seen[0]).toContain("STARGAZING");
    expect(previous.pause).toHaveBeenCalled();
    expect(previous.src).toBeNull();
    expect(telemetry()).toContain("CAROUSEL");
    expect(telemetry()).toContain("En espera");
  });

  test("los eventos tardíos de la pista anterior no afectan a la nueva", () => {
    startPlaying();
    const previous = audio();
    activate("Siguiente");
    for (const type of ["play", "playing", "timeupdate", "error", "ended"]) {
      act(() => previous.emit(type));
      // Tras cada evento: uno posterior podría ocultar el efecto del anterior.
      expect(telemetry(), type).toContain("CAROUSEL");
      expect(telemetry(), type).toContain("En espera");
      expect(container.textContent, type).not.toContain("-:--");
      expect(alerts(), type).toBe("");
    }
    act(() => vi.advanceTimersByTime(60_000));
    expect(telemetry()).toContain("En espera");
    expect(alerts()).toBe("");
  });

  test.each([
    ["error de red", () => emit("error")],
    ["tiempo de espera agotado", () => act(() => vi.advanceTimersByTime(10_000))],
  ])("%s: ofrece el embed con aviso y permite reintentar", (_name, failLoading) => {
    render();
    openTrack(1);
    activate("Reproducir");
    failLoading();
    expect(telemetry()).toContain("Embed disponible");
    expect(telemetry()).toContain("PreviewFallida");
    expect(alerts()).toContain("La preview ha fallado");
    expect(iframe()).toBeNull();
    expect(isDisabled("Ver embed")).toBe(false);

    activate("Reproducir");
    expect(FakeAudio.created).toHaveLength(2);
    expect(telemetry()).toContain("Cargando preview");
  });

  test.each([
    ["NotSupportedError", true],
    ["AbortError", false],
  ])("play() rechazado con %s: ¿fallo? %s", async (name, fails) => {
    render();
    openTrack(1);
    activate("Reproducir");
    activate("Pausar");
    audio().play.mockImplementation(() => Promise.reject(new DOMException("", name)));
    await act(async () => control("Reproducir").click());
    expect(alerts() !== "").toBe(fails);
  });

  test("desmontar el escritorio detiene el audio", () => {
    startPlaying();
    act(() => root.render(null));
    expect(audio().pause).toHaveBeenCalled();
    expect(audio().src).toBeNull();
  });
});

describe("embed al cambiar de vista", () => {
  const open = (name: string) =>
    act(() =>
      [...container.querySelectorAll("button")]
        .find((element) => element.textContent === name)!
        .click(),
    );
  const discreet = () => iframe()!.parentElement!.dataset.discreet === "true";

  test("se atenúa fuera del mapa sin recargarse y se recupera al volver", () => {
    render();
    open("Mapa Orbital 2D");
    openTrack(3);
    activate("Ver embed");
    const frame = iframe();
    expect(discreet()).toBe(false);
    for (const leave of ["Documentos", "Papelera", "Cerrar (Esc)"]) {
      open(leave);
      expect(discreet(), leave).toBe(true);
    }
    open("Mapa Orbital 2D");
    expect(discreet()).toBe(false);
    expect(iframe()).toBe(frame);
  });

  test("abierto en una carpeta se ve normal ahí y en el mapa", () => {
    render();
    openTrack(3);
    open("Documentos");
    activate("Ver embed");
    expect(discreet()).toBe(false);
    open("Mapa Orbital 2D");
    expect(discreet()).toBe(false);
    open("Papelera");
    expect(discreet()).toBe(true);
  });
});

describe("controles", () => {
  const isNativelyDisabled = (name: string) => control(name).disabled;

  test("disabled solo se usa sin pista: con ella el foco no debe perderse", () => {
    render();
    expect(["Anterior", "Reproducir", "Detener", "Siguiente"].map(isNativelyDisabled)).toEqual([
      false,
      true,
      true,
      false,
    ]);
    openTrack(3);
    activate("Ver embed");
    activate("Detener");
    expect(isDisabled("Detener")).toBe(true);
    expect(isNativelyDisabled("Detener")).toBe(false);
    expect(document.activeElement).toBe(control("Detener"));
  });

  test("sin pista solo se puede avanzar o retroceder", () => {
    render();
    expect(["Anterior", "Reproducir", "Detener", "Siguiente"].map(isDisabled)).toEqual([
      false,
      true,
      true,
      false,
    ]);
    activate("Reproducir");
    expect(FakeAudio.created).toHaveLength(0);
    activate("Anterior");
    expect(telemetry()).toContain("COFFEE BEAN");
  });

  test("un control inactivo no hace nada al pulsarlo", () => {
    render();
    openTrack(3);
    expect(isDisabled("Detener")).toBe(true);
    activate("Detener");
    expect(telemetry()).toContain("Embed disponible");
  });

  test("con el catálogo inválido todos quedan inactivos", () => {
    render(null);
    expect(["Anterior", "Reproducir", "Detener", "Siguiente"].every(isDisabled)).toBe(true);
    activate("Siguiente");
    expect(telemetry()).toContain("Sin pista seleccionada.");
  });

  test("Escape en el reproductor lo detiene sin cerrar el mapa; el segundo lo cierra", () => {
    render();
    const launcher = [...container.querySelectorAll("button")].find(
      (element) => element.textContent === "Mapa Orbital 2D",
    )!;
    act(() => launcher.click());
    openTrack(3);
    activate("Ver embed");
    const press = () =>
      act(() => {
        document.activeElement!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        );
      });

    press();
    expect(telemetry()).toContain("En espera");
    expect(container.querySelector("#window-title")).not.toBeNull();
    press();
    expect(container.querySelector("#window-title")).toBeNull();
  });

  test("Siguiente mueve también la selección del mapa", () => {
    render();
    act(() => container.querySelector<HTMLButtonElement>("main button")!.click());
    openTrack(3);
    expect(
      container.querySelector('svg [aria-pressed="true"]')?.getAttribute("aria-label"),
    ).toBe("3. SICKO MODE");
  });
});
