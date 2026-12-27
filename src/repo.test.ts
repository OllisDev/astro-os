import { describe, expect, test } from "vitest";

/** Reglas del repositorio que ningún otro test vería romperse. */

const styles = import.meta.glob<string>("./**/*.css", {
  eager: true,
  query: "?raw",
  import: "default",
});
const css = Object.values(styles)
  .join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "");

test("no hay archivos de audio locales", () => {
  const files = import.meta.glob(["/**/*.{mp3,wav,m4a,ogg,flac,aac}", "!/node_modules/**"]);
  expect(Object.keys(files)).toEqual([]);
});

describe("efectos CRT", () => {
  test("las capas de scanlines y barrido solo existen fuera del Modo Limpio", () => {
    const layers = css.match(/^.*\.crt\b.*::(before|after)/gm) ?? [];
    expect(layers.length).toBeGreaterThan(0);
    for (const selector of layers) expect(selector).toContain('[data-clean-mode="false"]');
  });

  test("la única animación continua en CSS es el barrido, y respeta reduced-motion", () => {
    expect(css.match(/animation[^;]*infinite/g)).toEqual(["animation: crt-sweep 8s linear infinite"]);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.crt\[data-clean-mode="false"\]::after \{\s*animation: crt-sweep/,
    );
  });

  test("el barrido desaparece mientras giran las órbitas: un solo bucle", () => {
    expect(css).toMatch(/:has\(\[data-orbiting="true"\]\)::after \{\s*display: none;/);
  });

  test("no se usan filtros blur ni backdrop-filter", () => {
    expect(css).not.toMatch(/blur\(|backdrop-filter/);
  });
});

describe("foco visible", () => {
  test("el contorno general mide 2px, con 2px de separación", () => {
    expect(css).toMatch(
      /^:focus-visible \{\s*outline: 2px solid var\(--crt-text\);\s*outline-offset: 2px;/m,
    );
  });

  test("los planetas llevan un contorno mayor, porque el SVG se reduce", () => {
    expect(css).toMatch(
      /^\.planet:focus-visible \{\s*outline: 6px solid var\(--crt-text\);\s*outline-offset: 6px;/m,
    );
  });

  test("solo el escritorio, que no es interactivo, oculta su contorno", () => {
    const hidden = [...css.matchAll(/([^{}]*)\{[^{}]*outline(?:-style|-width)?:\s*(?:none|0)\b/g)];
    expect(hidden.map(([, selector]) => selector?.trim())).toEqual([".desktop:focus"]);
  });
});
