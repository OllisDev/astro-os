import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { App } from './App';
import { Desktop } from './components/Desktop';
import { Folder } from './components/Folder';
import { FOLDERS } from './components/folders';
import { loadTracksCatalog } from './data/tracks.schema';

const noop = () => {};
const tracks = loadTracksCatalog();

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
    const html = renderToString(<Desktop tracks={tracks} cleanMode={cleanMode} onToggleCleanMode={noop} />);
    expect(html).toContain(`aria-pressed="${cleanMode}"`);
  });

  test('muestra todas las carpetas', () => {
    const html = renderToString(<Desktop tracks={tracks} cleanMode={false} onToggleCleanMode={noop} />);
    for (const { name } of FOLDERS) expect(html).toContain(name);
  });

  test.each([
    ['válido', tracks, false],
    ['inválido', null, true],
  ])('con catálogo %s el mapa indica si está inactivo, sin sacarlo del Tab', (_name, catalog, disabled) => {
    const html = renderToString(
      <Desktop tracks={catalog} cleanMode={false} onToggleCleanMode={noop} />,
    );
    const launchers = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    expect(launchers.includes('aria-disabled="true"')).toBe(disabled);
    expect(launchers).not.toMatch(/<button[^>]* disabled/);
  });
});

describe('Folder', () => {
  test.each(FOLDERS)('$name lista sus elementos o un estado vacío', (folder) => {
    const html = renderToString(<Folder folder={folder} onClose={noop} />);
    for (const { name } of folder.items) expect(html).toContain(name);
    expect(html.includes(folder.emptyMessage)).toBe(folder.items.length === 0);
  });
});
