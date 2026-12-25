import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { App } from './App';
import { Desktop } from './components/Desktop';
import { Folder } from './components/Folder';
import { FOLDERS } from './components/folders';

const noop = () => {};

afterEach(() => vi.unstubAllGlobals());

describe('App', () => {
  test.each([true, false])('con reduced-motion=%s arranca con ese Modo Limpio', (matches) => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches }) });
    const html = renderToString(<App />);
    expect(html).toContain(`data-clean-mode="${matches}"`);
    expect(html).toContain('Saltar (Esc)');
  });
});

describe('Desktop', () => {
  test.each([true, false])('refleja Modo Limpio=%s en aria-pressed', (cleanMode) => {
    const html = renderToString(<Desktop cleanMode={cleanMode} onToggleCleanMode={noop} />);
    expect(html).toContain(`aria-pressed="${cleanMode}"`);
  });

  test('muestra todas las carpetas', () => {
    const html = renderToString(<Desktop cleanMode={false} onToggleCleanMode={noop} />);
    for (const { name } of FOLDERS) expect(html).toContain(name);
  });

  test('marca como inactivos solo los accesos no disponibles, sin sacarlos del Tab', () => {
    const html = renderToString(<Desktop cleanMode={false} onToggleCleanMode={noop} />);
    const disabled = FOLDERS.filter((folder) => folder.disabled);
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(disabled.length);
    expect(html).not.toMatch(/<button[^>]* disabled/);
  });
});

describe('Folder', () => {
  test.each(FOLDERS)('$name lista sus elementos o un estado vacío', (folder) => {
    const html = renderToString(<Folder folder={folder} onClose={noop} />);
    for (const { name } of folder.items) expect(html).toContain(name);
    expect(html.includes(folder.emptyMessage)).toBe(folder.items.length === 0);
  });
});
