import { describe, expect, test } from "vitest";
import tracksJson from "./tracks.json";
import { TracksCatalogSchema, loadTracksCatalog } from "./tracks.schema";

const firstTrack = tracksJson[0]!;

/** Copia del catálogo real con la primera pista modificada. */
function withFirstTrack(changes: Record<string, unknown>): unknown[] {
  return [{ ...firstTrack, ...changes }, ...tracksJson.slice(1)];
}

/** Igual que withFirstTrack, pero modificando solo su bloque audio. */
function withFirstAudio(changes: Record<string, unknown>): unknown[] {
  return withFirstTrack({ audio: { ...firstTrack.audio, ...changes } });
}

/** Errores de validación como { code, path }; vacío si el catálogo es válido. */
function issuesOf(data: unknown) {
  const issues = TracksCatalogSchema.safeParse(data).error?.issues ?? [];
  return issues.map(({ code, path }) => ({ code, path: path.join(".") }));
}

describe("catálogo real (tracks.json)", () => {
  test("carga sin errores 17 pistas con order único del 1 al 17", () => {
    const tracks = loadTracksCatalog();
    const orders = tracks.map((t) => t.order).sort((a, b) => a - b);

    expect(tracks).toHaveLength(17);
    expect(orders).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
  });

  test("no repite id", () => {
    expect(new Set(loadTracksCatalog().map((t) => t.id)).size).toBe(17);
  });
});

describe("cantidad de pistas", () => {
  test("rechaza 16 pistas", () => {
    expect(issuesOf(tracksJson.slice(0, 16))).toContainEqual({
      code: "too_small",
      path: "",
    });
  });

  test("rechaza 18 pistas", () => {
    expect(issuesOf([...tracksJson, firstTrack])).toContainEqual({
      code: "too_big",
      path: "",
    });
  });
});

describe("order", () => {
  test("rechaza 17 pistas con un order duplicado", () => {
    expect(issuesOf(withFirstTrack({ order: 2 }))).toEqual([
      { code: "custom", path: "" },
    ]);
  });

  test.each([0, 18, 1.5])("rechaza order %s", (order) => {
    expect(issuesOf(withFirstTrack({ order })).map((i) => i.path)).toContain("0.order");
  });
});

describe("campos obligatorios y tipos", () => {
  test.each<[string, unknown[], string]>([
    ["title ausente", withFirstTrack({ title: undefined }), "0.title"],
    ["durationMs 0", withFirstTrack({ durationMs: 0 }), "0.durationMs"],
    ["durationMs negativo", withFirstTrack({ durationMs: -1 }), "0.durationMs"],
    ["externalLinks vacío", withFirstAudio({ externalLinks: [] }), "0.audio.externalLinks"],
    ["previewUrl inválida", withFirstAudio({ previewUrl: "no-url" }), "0.audio.previewUrl"],
    ["previewUrl ausente", withFirstAudio({ previewUrl: undefined }), "0.audio.previewUrl"],
    [
      "spotifyEmbedUrl inválida",
      withFirstAudio({ spotifyEmbedUrl: "no-url" }),
      "0.audio.spotifyEmbedUrl",
    ],
  ])("rechaza %s", (_name, data, path) => {
    expect(issuesOf(data).map((i) => i.path)).toEqual([path]);
  });
});

test("previewUrl acepta una URL", () => {
  const previewUrl = "https://example.com/preview";
  const [track] = loadTracksCatalog(withFirstAudio({ previewUrl }));
  expect(track?.audio.previewUrl).toBe(previewUrl);
});

describe("previewUrl null", () => {
  const externalLinks = [
    { provider: "youtube", url: "https://www.youtube.com/watch?v=ejemplo" },
  ];

  test("se acepta con un enlace externo, aunque tampoco haya embed", () => {
    const data = withFirstAudio({ previewUrl: null, spotifyEmbedUrl: null, externalLinks });
    expect(issuesOf(data)).toEqual([]);
  });

  test("se rechaza si no hay ningún enlace externo", () => {
    const data = withFirstAudio({ previewUrl: null, externalLinks: [] });
    expect(issuesOf(data).map((i) => i.path)).toEqual(["0.audio.externalLinks"]);
  });
});

describe("loadTracksCatalog con datos inválidos", () => {
  test("lanza un error explícito que señala el campo incorrecto", () => {
    const load = () => loadTracksCatalog(withFirstTrack({ durationMs: 0 }));
    expect(load).toThrow(/tracks\.json no cumple el contrato/);
    expect(load).toThrow(/durationMs/);
  });

  test("lanza un error si los datos no son un array", () => {
    expect(() => loadTracksCatalog({})).toThrow(/tracks\.json no cumple el contrato/);
  });
});
