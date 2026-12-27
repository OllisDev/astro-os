# ASTRO-OS

Un sistema operativo retro con un mapa orbital 2D: cada uno de sus 17 planetas es una pista de _Astroworld_. Al elegir uno se ve su telemetría ficticia y se puede escuchar en el reproductor oficial de Spotify.

> **Homenaje no oficial.** Proyecto de portfolio sin ánimo comercial y sin relación con Travis Scott, su discográfica ni Spotify. El repositorio y la imagen Docker no contienen audio.

## Arranque

Con Docker:

```bash
git clone https://github.com/OllisDev/astro-os.git
cd astro-os
docker compose up --build -d
curl -I http://localhost:8080   # HTTP/1.1 200 OK
```

La web queda en <http://localhost:8080>. Para pararla: `docker compose down`.

Para desarrollar, con Node 22 (22.22.2 o posterior), 24 (24.15 o posterior) o 26:

```bash
npm ci
npm run dev
```

En Windows, clona el repositorio dentro del sistema de archivos Linux de WSL2 (no en `/mnt/c/...`) y activa la integración de esa distribución en Docker Desktop, en _Settings > Resources > WSL integration_.

No hacen falta variables de entorno ni claves.

## Verificación

```bash
npm run typecheck   # TypeScript estricto
npm run test        # Vitest
npm run build       # build de producción en dist/
```

Los tests cubren la validación del catálogo, la máquina de estados del reproductor, el teclado del escritorio y del mapa, la telemetría, los fallos de preview y embed, y el apagado de efectos.

## Despliegue

Cada push a `main` ejecuta las tres comprobaciones y, si pasan, publica `dist/` en GitHub Pages ([`deploy.yml`](.github/workflows/deploy.yml)). La primera vez hay que elegir _GitHub Actions_ como origen en _Settings > Pages_ del repositorio.

## Controles

| Tecla | Acción |
| :-- | :-- |
| `Tab` | Recorre accesos, planetas y controles |
| Flechas | Pasan de un planeta a otro |
| `Enter` / `Space` | Activan el elemento enfocado |
| `Escape` | Salta el arranque, detiene el reproductor si tiene el foco o cierra la ventana |

**Modo Limpio**, en la barra de tareas, quita las scanlines y detiene las órbitas. Se activa automáticamente si el sistema pide `prefers-reduced-motion: reduce`.

## Arquitectura

El proyecto sigue SDD (desarrollo guiado por especificación): primero se escribe qué debe cumplir y después se implementa por tareas.

- [`docs/spec.md`](docs/spec.md): alcance y criterios de aceptación.
- [`docs/contracts/`](docs/contracts/): contratos de datos, reproductor, interfaz y Docker.
- [`TODO.md`](TODO.md): tareas por hitos.
- [`AGENTS.md`](AGENTS.md): reglas para los agentes de IA que han participado en el desarrollo.

El código usa React, TypeScript, Vite y CSS Modules, sin backend:

```text
src/
  data/        Catálogo de pistas y su validación con Zod
  state/       Máquina de estados del reproductor
  components/  Arranque, escritorio, mapa SVG, telemetría y reproductor
  styles/      Paleta, tipografía y capas CRT
```

- **Catálogo:** se valida al arrancar. Si no cumple el contrato, el mapa se desactiva y el resto sigue funcionando.
- **Reproductor:** las transiciones son una función pura; un único `<audio>` se crea al reproducir y se libera al cambiar de pista.
- **Mapa:** un solo bucle de animación mueve los planetas sin volver a renderizar React.

## Límites conocidos

- **Sin previews propias:** ninguna pista del catálogo tiene hoy `previewUrl`, así que se escuchan con "Ver embed" o en Spotify.
- **El embed es de otro origen:** la web no puede cambiar su aspecto, saber si está sonando ni controlarlo. `Escape` y Modo Limpio tampoco actúan dentro de él.
- **Volumen:** lo gestionan Spotify y el sistema operativo; ASTRO-OS no tiene control propio.
- **Embed bloqueado o muy lento:** si no responde en 20 segundos se muestra un aviso y queda el enlace a Spotify.
- **Etiquetas del mapa:** pueden tapar en parte un planeta vecino, sobre todo en móvil.
- **Navegadores:** solo se ha probado en Chromium.

## Créditos

La fuente Rubik Glitch se distribuye con licencia SIL OFL 1.1 ([texto](public/fonts/rubik-glitch-OFL.txt)). _Astroworld_ y los títulos de sus pistas pertenecen a sus titulares.
