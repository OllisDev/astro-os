// @vitest-environment jsdom
import { StrictMode, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from './App';
import tracksJson from './data/tracks.json';
import * as catalog from './data/tracks.schema';

let root: Root;
let container: HTMLElement;
let systemPrefersReducedMotion: (reduce: boolean) => void;

/** jsdom no incluye matchMedia: simulación mínima que admite cambios en caliente. */
function stubMatchMedia(reduce: boolean) {
  const query = Object.assign(new EventTarget(), { matches: reduce });
  vi.stubGlobal('matchMedia', () => query);
  systemPrefersReducedMotion = (matches) => {
    query.matches = matches;
    act(() => query.dispatchEvent(new Event('change')));
  };
}

function renderApp({ reduce = false } = {}) {
  stubMatchMedia(reduce);
  act(() =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  );
}

function press(key: string) {
  act(() => {
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
}

function button(name: string): HTMLButtonElement {
  const found = [...container.querySelectorAll('button')].find(
    (element) => (element.getAttribute('aria-label') ?? element.textContent) === name,
  );
  if (!found) throw new Error(`No hay ningún botón "${name}"`);
  return found;
}

/** Enter y Espacio en un botón nativo equivalen a un clic; jsdom no lo simula. */
function activate(name: string) {
  const target = button(name);
  act(() => {
    target.focus();
    target.click();
  });
}

const mainLabel = () => container.querySelector('main')?.getAttribute('aria-label');
const windowTitle = () => container.querySelector('#window-title')?.textContent;
const notice = () => container.querySelector('[role="status"]')?.textContent;
const cleanMode = () => container.querySelector('.crt')?.getAttribute('data-clean-mode');

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Boot', () => {
  test('enfoca el botón de salto y no pasa al escritorio antes de tiempo', () => {
    renderApp();
    expect(document.activeElement).toBe(button('Saltar (Esc)'));
    act(() => vi.advanceTimersByTime(1000));
    expect(mainLabel()).toBe('Arranque de ASTRO-OS');
  });

  test('pasa solo al escritorio al terminar', () => {
    renderApp();
    act(() => vi.advanceTimersByTime(5000));
    expect(mainLabel()).toBe('Escritorio');
  });

  test.each([
    ['Escape', () => press('Escape')],
    ['el botón', () => activate('Saltar (Esc)')],
  ])('se omite con %s y el foco pasa al escritorio', (_name, skip) => {
    renderApp();
    skip();
    expect(mainLabel()).toBe('Escritorio');
    expect(document.activeElement).toBe(container.querySelector('main'));
  });

  test('ignora otras teclas', () => {
    renderApp();
    press('a');
    expect(mainLabel()).toBe('Arranque de ASTRO-OS');
  });
});

describe('Escritorio y carpetas', () => {
  beforeEach(() => {
    renderApp();
    press('Escape');
  });

  test('los controles siguen el orden visual y solo están desactivados los que exigen una pista', () => {
    const buttons = [...container.querySelectorAll('button')];
    expect(
      buttons.map((element) => element.getAttribute('aria-label') ?? element.textContent),
    ).toEqual([
      'Mapa Orbital 2D',
      'Documentos',
      'Papelera',
      'Anterior',
      'Reproducir',
      'Detener',
      'Siguiente',
      'Modo Limpio',
    ]);
    for (const element of buttons) {
      expect(element.tabIndex).toBe(0);
      const needsTrack = ['Reproducir', 'Detener'].includes(
        element.getAttribute('aria-label') ?? '',
      );
      expect(element.disabled).toBe(needsTrack);
    }
  });

  test('abrir una carpeta la muestra y enfoca su botón de cierre', () => {
    activate('Documentos');
    expect(windowTitle()).toBe('Documentos');
    expect(document.activeElement).toBe(button('Cerrar (Esc)'));
    expect(button('Documentos').getAttribute('aria-expanded')).toBe('true');
  });

  test('LEEME.TXT conserva el aviso de homenaje y enlaza el repositorio', () => {
    activate('Documentos');
    const readme = container.querySelector('details')!;
    expect(readme.textContent).toContain('homenaje no oficial');
    expect(readme.textContent).toContain('SDD');
    expect([...readme.querySelectorAll('a')].map((link) => link.href)).toEqual([
      'https://github.com/OllisDev/astro-os',
    ]);
  });

  test.each([
    ['Escape', () => press('Escape')],
    ['el botón', () => activate('Cerrar (Esc)')],
  ])('cerrar con %s devuelve el foco al acceso que la abrió', (_name, close) => {
    activate('Papelera');
    close();
    expect(windowTitle()).toBeUndefined();
    expect(document.activeElement).toBe(button('Papelera'));
  });

  test('Escape cierra la carpeta aunque el foco esté fuera de ella', () => {
    activate('Documentos');
    act(() => button('Modo Limpio').focus());
    press('Escape');
    expect(windowTitle()).toBeUndefined();
  });

  test('abrir otra carpeta sustituye a la actual y actualiza el foco', () => {
    activate('Documentos');
    activate('Papelera');
    expect(container.querySelectorAll('#window-title')).toHaveLength(1);
    expect(windowTitle()).toBe('Papelera');
    expect(container.textContent).toContain('La papelera está vacía.');
    expect(document.activeElement).toBe(button('Cerrar (Esc)'));
    press('Escape');
    expect(document.activeElement).toBe(button('Papelera'));
  });
});

describe('Catálogo inválido', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(catalog, 'loadTracksCatalog').mockImplementation(() => {
      throw new Error('tracks.json no cumple el contrato');
    });
    renderApp();
    press('Escape');
  });

  test('informa en consola y el mapa inactivo avisa sin abrir ventana ni perder el foco', () => {
    expect(console.error).toHaveBeenCalled();
    activate('Mapa Orbital 2D');
    expect(notice()).toContain('Mapa orbital no disponible');
    expect(windowTitle()).toBeUndefined();
    expect(document.activeElement).toBe(button('Mapa Orbital 2D'));
  });

  test('el aviso del mapa se retira al abrir una carpeta', () => {
    activate('Mapa Orbital 2D');
    activate('Documentos');
    expect(notice()).toBe('');
  });
});

describe('Mapa orbital y telemetría', () => {
  const planets = () => [...container.querySelectorAll<SVGGElement>('svg [role="button"]')];
  const positions = () => planets().map((planet) => planet.getAttribute('transform'));
  const telemetry = () => container.querySelector('[aria-live]')?.textContent;
  const focusPlanet = (order: number) => act(() => planets()[order - 1]!.focus());
  const focusedOrder = () => planets().indexOf(document.activeElement as SVGGElement) + 1;

  /** Fotogramas pedidos en dos segundos: 0 si no hay ningún bucle en marcha. */
  function framesRequested() {
    const spy = vi.spyOn(globalThis, 'requestAnimationFrame');
    act(() => vi.advanceTimersByTime(2000));
    const calls = spy.mock.calls.length;
    spy.mockRestore();
    return calls;
  }

  function openMap(options?: { reduce: boolean }) {
    renderApp(options);
    press('Escape');
    activate('Mapa Orbital 2D');
  }

  test('muestra los 17 planetas con orden y título, todos alcanzables con Tab', () => {
    openMap();
    expect(windowTitle()).toBe('Mapa Orbital 2D');
    expect(planets().map((planet) => planet.getAttribute('aria-label'))).toEqual(
      tracksJson.map((track) => `${track.order}. ${track.title}`),
    );
    expect(planets().every((planet) => planet.tabIndex === 0)).toBe(true);
    expect(telemetry()).toContain('Sin pista seleccionada.');
  });

  test.each([
    ['ArrowRight', 1, 2],
    ['ArrowDown', 1, 2],
    ['ArrowRight', 17, 1],
    ['ArrowLeft', 2, 1],
    ['ArrowUp', 2, 1],
    ['ArrowLeft', 1, 17],
  ])('%s mueve el foco del planeta %i al %i sin seleccionar', (key, from, to) => {
    openMap();
    focusPlanet(from);
    press(key);
    expect(focusedOrder()).toBe(to);
    expect(container.querySelector('svg [aria-pressed="true"]')).toBeNull();
  });

  test.each([
    ['Enter', () => press('Enter')],
    ['Espacio', () => press(' ')],
    [
      'clic',
      () => act(() => planets()[2]!.dispatchEvent(new MouseEvent('click', { bubbles: true }))),
    ],
  ])('%s selecciona la pista y actualiza la telemetría', (_name, select) => {
    openMap();
    focusPlanet(3);
    select();
    expect(planets().filter((planet) => planet.getAttribute('aria-pressed') === 'true')).toEqual([
      planets()[2],
    ]);
    const track = tracksJson[2]!;
    for (const text of [
      'SICKO MODE',
      '03 / 17',
      '5:12',
      track.telemetry.sector,
      track.telemetry.coordinates,
      'Embed disponible',
      'No disponible',
    ]) {
      expect(telemetry()).toContain(text);
    }
  });

  test('la ventana guía al usuario hasta que hay una pista activa', () => {
    const mapWindow = () => container.querySelector('main section')?.textContent;
    openMap();
    focusPlanet(17);
    expect(mapWindow()).toContain('Elige un planeta');
    press('Enter');
    expect(mapWindow()).toContain('Pista activa: 17 — COFFEE BEAN');
    expect(mapWindow()).not.toContain('Elige un planeta');
    press('ArrowRight');
    expect(mapWindow()).toContain('Pista activa: 17 — COFFEE BEAN');
    expect(mapWindow()).toContain('01 STARGAZING');
  });

  const labels = () =>
    [...container.querySelectorAll<SVGGElement>('svg [data-active]')].map((label) => ({
      text: label.textContent,
      active: label.dataset.active === 'true',
      placed: label.hasAttribute('transform'),
    }));
  const hover = (order: number, type: 'mouseover' | 'mouseout') =>
    act(() => planets()[order - 1]!.dispatchEvent(new MouseEvent(type, { bubbles: true })));

  test.each([false, true])(
    'solo llevan etiqueta el planeta activo, el enfocado y el señalado (reduce=%s)',
    (reduce) => {
      openMap({ reduce });
      expect(labels()).toEqual([]);
      focusPlanet(3);
      expect(labels()).toEqual([{ text: '03 SICKO MODE', active: false, placed: true }]);
      press('Enter');
      expect(labels()).toEqual([{ text: '03 SICKO MODE', active: true, placed: true }]);
      press('ArrowRight');
      hover(17, 'mouseover');
      expect(labels()).toEqual([
        { text: '03 SICKO MODE', active: true, placed: true },
        { text: '04 R.I.P. SCREW', active: false, placed: true },
        { text: '17 COFFEE BEAN', active: false, placed: true },
      ]);
      hover(17, 'mouseout');
      activate('Modo Limpio');
      expect(labels().map(({ text }) => text)).toEqual(['03 SICKO MODE']);
    },
  );

  test('la ruta une las 17 pistas y destaca los tramos de la activa', () => {
    const routes = () =>
      [...container.querySelectorAll('svg polyline')].map(
        (line) => line.getAttribute('points')!.split(' ').filter(Boolean),
      );
    openMap({ reduce: true });
    const [route, active] = routes();
    expect(route).toHaveLength(17);
    expect(active).toEqual([]);
    focusPlanet(3);
    press('Enter');
    expect(routes()[1]).toEqual(route!.slice(1, 4));
    activate('Siguiente');
    expect(routes()[1]).toEqual(route!.slice(2, 5));
    focusPlanet(1);
    press('Enter');
    expect(routes()[1]).toEqual(route!.slice(0, 2));
    focusPlanet(17);
    press('Enter');
    expect(routes()[1]).toEqual(route!.slice(15));
  });

  test('elegir otra pista sustituye a la anterior', () => {
    openMap();
    focusPlanet(3);
    press('Enter');
    press('ArrowRight');
    press('Enter');
    expect(container.querySelectorAll('svg [aria-pressed="true"]')).toHaveLength(1);
    expect(telemetry()).toContain('R.I.P. SCREW');
    expect(telemetry()).not.toContain('SICKO MODE');
  });

  test('cerrar el mapa conserva la telemetría y devuelve el foco', () => {
    openMap();
    focusPlanet(3);
    press('Enter');
    press('Escape');
    expect(windowTitle()).toBeUndefined();
    expect(document.activeElement).toBe(button('Mapa Orbital 2D'));
    expect(telemetry()).toContain('SICKO MODE');
  });

  test('las órbitas se mueven y Modo Limpio las congela donde estén', () => {
    openMap();
    const start = positions();
    act(() => vi.advanceTimersByTime(2000));
    const moved = positions();
    expect(moved).not.toEqual(start);

    activate('Modo Limpio');
    const frozen = positions();
    expect(framesRequested()).toBe(0);
    expect(positions()).toEqual(frozen);
    expect(frozen).not.toEqual(start);
  });

  test('cerrar el mapa detiene su bucle de animación', () => {
    openMap();
    expect(framesRequested()).toBeGreaterThan(0);
    press('Escape');
    expect(framesRequested()).toBe(0);
  });

  test('con reduced-motion no se mueven, ni desactivando Modo Limpio', () => {
    openMap({ reduce: true });
    activate('Modo Limpio');
    expect(cleanMode()).toBe('false');
    const start = positions();
    act(() => vi.advanceTimersByTime(2000));
    expect(positions()).toEqual(start);
  });
});

describe('Modo Limpio', () => {
  test('se activa y desactiva desde la barra de tareas', () => {
    renderApp();
    press('Escape');
    expect(cleanMode()).toBe('false');

    activate('Modo Limpio');
    expect(cleanMode()).toBe('true');
    expect(button('Modo Limpio').getAttribute('aria-pressed')).toBe('true');

    activate('Modo Limpio');
    expect(cleanMode()).toBe('false');
  });

  test('con reduced-motion está activo desde el arranque y en el escritorio', () => {
    renderApp({ reduce: true });
    expect(cleanMode()).toBe('true');
    press('Escape');
    expect(button('Modo Limpio').getAttribute('aria-pressed')).toBe('true');
  });

  test('se activa si el sistema pide menos movimiento con la app abierta', () => {
    renderApp();
    systemPrefersReducedMotion(true);
    expect(cleanMode()).toBe('true');
  });

  test('no se desactiva solo cuando el sistema deja de pedirlo', () => {
    renderApp({ reduce: true });
    systemPrefersReducedMotion(false);
    expect(cleanMode()).toBe('true');
  });
});
