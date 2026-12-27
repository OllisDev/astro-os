import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Evita instalar @types/node solo para leer dos variables.
declare const process: { env: Record<string, string | undefined> };

// GitHub Pages sirve la web en /<repositorio>/; en local y en Docker está en la raíz.
const { GITHUB_ACTIONS, GITHUB_REPOSITORY } = process.env;
const repoName = GITHUB_ACTIONS === 'true' ? GITHUB_REPOSITORY?.split('/')[1] : undefined;

export default defineConfig({
  base: repoName ? `/${repoName}/` : '/',
  plugins: [react()],
  test: {
    environment: 'node',
    // CSS real: repo.test.ts comprueba las reglas de Modo Limpio.
    css: true,
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
  },
});
