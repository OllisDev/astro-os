// @vitest-environment jsdom
import { StrictMode, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from './App';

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
    (element) => element.textContent === name,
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
const folderTitle = () => container.querySelector('#folder-title')?.textContent;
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

  test('todos los controles son enfocables y siguen el orden visual', () => {
    const buttons = [...container.querySelectorAll('button')];
    expect(buttons.map((element) => element.textContent)).toEqual([
      'Mapa Orbital 2D',
      'Documentos',
      'Papelera',
      'Modo Limpio',
    ]);
    for (const element of buttons) {
      expect(element.tabIndex).toBe(0);
      expect(element.disabled).toBe(false);
    }
  });

  test('abrir una carpeta la muestra y enfoca su botón de cierre', () => {
    activate('Documentos');
    expect(folderTitle()).toBe('Documentos');
    expect(document.activeElement).toBe(button('Cerrar (Esc)'));
    expect(button('Documentos').getAttribute('aria-expanded')).toBe('true');
  });

  test.each([
    ['Escape', () => press('Escape')],
    ['el botón', () => activate('Cerrar (Esc)')],
  ])('cerrar con %s devuelve el foco al acceso que la abrió', (_name, close) => {
    activate('Papelera');
    close();
    expect(folderTitle()).toBeUndefined();
    expect(document.activeElement).toBe(button('Papelera'));
  });

  test('Escape cierra la carpeta aunque el foco esté fuera de ella', () => {
    activate('Documentos');
    act(() => button('Modo Limpio').focus());
    press('Escape');
    expect(folderTitle()).toBeUndefined();
  });

  test('abrir otra carpeta sustituye a la actual y actualiza el foco', () => {
    activate('Documentos');
    activate('Papelera');
    expect(container.querySelectorAll('#folder-title')).toHaveLength(1);
    expect(folderTitle()).toBe('Papelera');
    expect(container.textContent).toContain('La papelera está vacía.');
    expect(document.activeElement).toBe(button('Cerrar (Esc)'));
    press('Escape');
    expect(document.activeElement).toBe(button('Papelera'));
  });

  test('el mapa inactivo muestra un aviso, sin abrir ventana ni perder el foco', () => {
    activate('Mapa Orbital 2D');
    expect(notice()).toBe('Mapa orbital no disponible todavía.');
    expect(folderTitle()).toBeUndefined();
    expect(document.activeElement).toBe(button('Mapa Orbital 2D'));
  });

  test('el aviso del mapa se retira al abrir una carpeta', () => {
    activate('Mapa Orbital 2D');
    activate('Documentos');
    expect(notice()).toBe('');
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
