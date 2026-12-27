# TODO.md — ASTRO-OS

Plan inicial de implementación guiado por `docs/spec.md`, `docs/contracts/*` y `AGENTS.md`.
Regla: completar **una tarea a la vez** y marcar `[x]` solo tras verificar su criterio de salida.

---

## Hito 1 — Instalación y base del proyecto

- [x] **1.1** Inicializar proyecto en ruta Linux de WSL2 con React + TypeScript estricto (`strict: true`) + Vite.
- [x] **1.2** Instalar y configurar `zod` y `vitest`, verificando los scripts `typecheck`, `test` y `build` en `package.json`.
- **Criterio de verificación del Hito 1:** `npm run typecheck`, `npm run test` y `npm run build` ejecutan sin errores sobre una plantilla base.

---

## Hito 2 — Base de datos, validación y escritorio retro

- [x] **2.1** Crear `src/data/tracks.json` con las 17 pistas de _Astroworld_, `order` único (1–17) y `previewUrl: string | null` + _fallback_ de enlace/embed.
- [x] **2.2** Implementar `src/data/tracks.schema.ts` con `TracksCatalogSchema` (Zod) y cargador con fallo explícito si no cumple el contrato.
- [x] **2.3** Construir `Boot` (con salto por tecla/botón), `Desktop` (barra de tareas y carpetas) y vistas básicas de carpeta con estado vacío controlado.
- [x] **2.4** Añadir estilos CRT base y conmutador de **Modo Limpio** respetando `prefers-reduced-motion` (`ui-a11y-contract.md`).
- **Criterio de verificación del Hito 2:** `npm run typecheck` en verde, test de Zod rechazando catálogos inválidos (distinto de 17 pistas o `order` duplicado), y `Boot -> Desktop -> Folder` navegable con teclado.

---

## Hito 3 — Mapa orbital 2D y telemetría

- [x] **3.1** Implementar `OrbitalMap` en SVG con los 17 nodos, foco visible (`Tab`/`Arrow`) y activación con `Enter`/`Space` o clic.
- [x] **3.2** Conectar `Telemetry` para mostrar orden, título, duración, coordenadas ficticias y estado actual en menos de 100 ms tras seleccionar pista.
- [x] **3.3** Verificar que `Modo Limpio` y `prefers-reduced-motion: reduce` detienen la animación orbital continua sin errores en consola.
- **Criterio de verificación del Hito 3:** `npm run test` en verde (navegación, foco y actualización de telemetría) y `npm run build` sin advertencias críticas.

---

## Hito 4 — Reproductor desacoplado y resiliencia de audio

- [x] **4.1** Implementar la máquina de estados del reproductor (`player-state-contract.md`) garantizando limpieza de `<audio>` previo al cambiar de pista (`SELECT_TRACK`).
- [x] **4.2** Integrar reproducción de _preview_ en `<audio>` HTML5 cuando exista `previewUrl` válida y transiciones a `playing_preview` / `paused` / `error`.
- [x] **4.3** Implementar `AudioPlayer` con _fallback_ automático a _embed_ oficial o enlaces externos cuando `previewUrl` sea `null` o falle el `iframe`, manteniendo intacto el mapa orbital.
- **Criterio de verificación del Hito 4:** tests en Vitest cubriendo `previewUrl: null`, fallo de carga y cambio de pista sin fugas de estado; cero archivos `.mp3`/`.wav`/`.m4a` en el repo.

---

## Hito 5 — Runtime WSL2 + Docker Compose y cierre de portfolio

- [x] **5.1** Crear `Dockerfile` multi-stage (`node` -> `nginx:alpine`), `nginx.conf` (`try_files` SPA) y `compose.yaml` exponiendo `8080:80` desde ruta Linux en WSL2.
- [x] **5.2** Ejecutar auditoría de `reviewer` sobre `git diff` (accesibilidad, contraste CRT, sin `requestAnimationFrame` duplicados, contratos intactos).
- [x] **5.3** Redactar `README.md` con arquitectura, aviso de homenaje no oficial, limitaciones de _embeds_ y comandos de arranque/verificación.
- **Criterio de verificación del Hito 5:** `npm run typecheck && npm run test && npm run build` en verde, `docker compose up --build -d` levantado y `curl -I http://localhost:8080` devolviendo `200 OK`.
