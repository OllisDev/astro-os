# AGENTS.md — ASTRO-OS

Este archivo gobierna el trabajo de cualquier agente o subagente de IA en **ASTRO-OS**.
La fuente de verdad del proyecto es `docs/spec.md` junto con `docs/contracts/`. Si una instrucción entra en conflicto con ellos, detente y pregunta antes de editar.

## 1. Filosofía SDD (obligatoria)

- **No _vibe-coding_:** no generes módulos enteros sin plan previo ni inventes arquitectura fuera de `docs/contracts/`.
- **Una tarea acotada por iteración:** trabaja solo sobre el ítem activo de `TODO.md`.
- **Contratos inmutables en implementación:** ningún agente implementador puede modificar `docs/spec.md` ni `docs/contracts/` sin aprobación explícita del usuario.
- **Dirección visual deliberada:** el estilo CRT/retro no equivale a _placeholders_ ASCII planos; los ajustes estéticos (paleta verde/negro, tipografía, jerarquía) deben seguir `docs/contracts/ui-a11y-contract.md`.
- **Audio y licencias:** prohibido añadir archivos `.mp3`/`.wav`/`.m4a` del álbum al repositorio o a la imagen Docker. El flujo normal asume `previewUrl: string | null` con _fallback_ a _embed_ oficial o enlaces externos.

## 2. Stack cerrado

- **Frontend:** React + TypeScript estricto (`strict: true`) + Vite + CSS nativo / CSS Modules.
- **Tipografía:** _display_ retro/inspirada en _Astroworld_ con _fallback_ seguro (sin depender de fuentes propietarias sin licencia) combinada con monoespaciada tabular para telemetría.
- **Render:** SVG para el mapa orbital 2D y DOM/CSS para el escritorio retro, barra de tareas y panel CRT. Prohibido WebGL / Three.js.
- **Validación:** Zod (`TracksCatalogSchema` para `tracks.json`).
- **Tests:** Vitest.
- **Runtime local:** WSL2 (repo en sistema de archivos Linux, nunca `/mnt/c/...`) + Docker Compose (`node` -> `nginx:alpine` en `8080:80`).
- **Dependencias:** prohibido instalar paquetes nuevos en `package.json` sin aprobación explícita del usuario.

## 3. Estructura de referencia

```text
docs/
  spec.md
  contracts/
    track-schema.md
    player-state-contract.md
    ui-a11y-contract.md
    docker-runtime-contract.md
src/
  data/          # tracks.json + validación Zod
  state/         # máquina de estados del reproductor
  components/    # Boot, Desktop, Folder, OrbitalMap, Telemetry, AudioPlayer
  styles/        # CRT, scanlines, Modo Limpio / reduced-motion
TODO.md
AGENTS.md
```

## 4. Comandos de verificación

Antes de dar por cerrada cualquier tarea, ejecuta y reporta el resultado de los comandos aplicables:

- `npm run typecheck` — cero errores de TypeScript.
- `npm run test` — todos los tests de Vitest en verde.
- `npm run build` — build de producción limpio.
- `docker compose up --build -d` y `curl -I http://localhost:8080` — comprobar `200 OK` cuando se toque infra (`Dockerfile`, `nginx.conf`, `compose.yaml`).

## 5. Subagentes y permisos

| Subagente         | Responsabilidad                                                                                                                             | Puede editar                                                                                  | Prohibido editar / hacer                                                                                       |
| :---------------- | :------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------- |
| **`architect`**   | Traducir `docs/spec.md` y contratos a tareas atómicas en `TODO.md`, revisar diseño y detectar ambigüedades.                                 | Ningún archivo de `src/` ni infra (solo propone cambios o actualiza `TODO.md` si se le pide). | `src/**`, `Dockerfile`, `compose.yaml`, `nginx.conf`, `package.json`. No ejecutar _builds_ que alteren código. |
| **`implementer`** | Implementar **una sola tarea** de `TODO.md` respetando los contratos y el stack cerrado.                                                    | `src/**`, `public/**`, `index.html`, infra si la tarea lo pide.                               | `docs/spec.md`, `docs/contracts/**`, `AGENTS.md`. Prohibido añadir dependencias o borrar tests.                |
| **`tester`**      | Escribir y ejecutar tests en Vitest (esquema Zod, 17 pistas, transiciones de estado y _fallbacks_ con `previewUrl: null`).                  | `src/**/*.test.ts(x)`, `tests/**`.                                                            | Lógica de producción (`src/**` no test) salvo petición explícita; no modificar `docs/**`.                      |
| **`reviewer`**    | Auditar `git diff` contra `spec.md` y `docs/contracts/` (accesibilidad, foco, `prefers-reduced-motion`, rendimiento CRT, cero audio local). | Ninguno (solo lectura y reporte).                                                             | Cualquier edición de archivos. Reporta hallazgos por severidad (Bloqueante / Importante / Menor).              |

## 6. Reglas de salida y cierre de tarea

Al finalizar una iteración, todo agente debe devolver:

1. Resumen breve de qué archivos tocó y por qué (1-3 líneas).
2. Resultado real de los comandos de verificación ejecutados (o indicar explícitamente qué no se ejecutó).
3. Cualquier riesgo, supuesto o _fallback_ pendiente alineado con `docs/spec.md`.
