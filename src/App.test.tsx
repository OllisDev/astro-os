import { renderToString } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from './App';

test('la plantilla base renderiza sin errores', () => {
  expect(renderToString(<App />)).toContain('ASTRO-OS');
});
