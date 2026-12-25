# ASTRO-OS - Spec Principal

## 1. Objetivo

Desarrollar **ASTRO-OS**, una página web interactiva con estética de sistema operativo antiguo que incluye un escritorio retro y un mapa orbital 2D donde **17 planetas** representan las pistas del álbum _Astroworld_ (Travis Scott). Al seleccionar un planeta, se muestra telemetría ficticia y reproducción desacoplada mediante _preview_ de audio (si existe `previewUrl` válida) o _embed_ oficial y enlaces externos.

## 2. Alcance del MVP

- **Página de inicio:**
  i. Animación de encendido estilo OS antiguo (con opción de omitir/saltar).
  ii. Escritorio interactivo (carpetas y barra de tareas).
- **Mapa orbital 2D:** aplicación dentro del escritorio que, al abrirse, despliega un SVG con los 17 nodos (uno por pista del álbum).
- Navegación completa con ratón y teclado (`Tab`, `Arrow`, `Enter`/`Space`, `Escape`).
- Panel de telemetría estilo terminal CRT (título, orden, duración, coordenadas orbitales ficticias y estado de audio).
- **Reproducción desacoplada:**
  - _Preview_ vía `<audio>` HTML5 si existe `previewUrl` válida.
  - _Embed_ oficial (Spotify/YouTube) o enlace externo si no hay _preview_ o falla la carga.
- Conmutador de **Modo Limpio** (desactiva _scanlines_ y reduce movimiento), respetando `prefers-reduced-motion`.
- Catálogo estático validado (`tracks.json`).

## 3. No-goals (Fuera de alcance)

- **No** se incluirán archivos `.mp3` ni audio protegido dentro del repositorio o imagen Docker.
- **No** habrá backend con base de datos, autenticación, perfiles de usuario ni _scrobbling_.
- **No** se usará WebGL / Three.js en el MVP (render 2D ligero).
- **No** se garantiza sincronización bidireccional (`play/pause/ended`) con _iframes_ externos.
- **No** es un producto comercial ni tiene relación oficial con el artista o la discográfica.

## 4. Criterios de aceptación (EARS)

### Página de inicio

- **CA-01:** _WHEN_ finaliza la animación de encendido (o el usuario la omite), _THE system SHALL_ mostrar el escritorio interactivo y la barra de tareas en menos de 500 ms.
- **CA-02:** _WHEN_ el usuario activa una carpeta del escritorio, _THE system SHALL_ abrir su vista correspondiente y listar al menos sus elementos definidos (o un estado vacío explícito).

### Navegación y mapa orbital 2D

- **CA-03:** _WHEN_ la aplicación termina de cargar, _THE system SHALL_ renderizar los 17 planetas orbitales y dejar la consola en estado `idle` sin errores en consola.
- **CA-04:** _WHEN_ el usuario hace clic o pulsa `Enter`/`Space` sobre un planeta enfocado, _THE system SHALL_ seleccionarlo como pista activa y actualizar el panel de telemetría en menos de 100 ms.
- **CA-05:** _WHILE_ el usuario navega con `Tab` o teclas de dirección, _THE system SHALL_ mostrar un indicador de foco visible con contraste suficiente sobre el fondo oscuro.

### Reproducción y resiliencia (Fallback)

- **CA-06:** _WHEN_ el usuario selecciona una pista con `previewUrl` válida y pulsa reproducir, _THE system SHALL_ iniciar la reproducción en `<audio>` HTML5 y pasar al estado `playing_preview`.
- **CA-07:** _IF_ una pista tiene `previewUrl: null`, _THEN THE system SHALL_ mostrar directamente el _embed_ oficial o los enlaces externos sin pasar por estado de error crítico.
- **CA-08:** _IF_ falla la carga de la _preview_ o un bloqueador impide cargar el _iframe_, _THEN THE system SHALL_ cambiar al estado `embed_fallback` o `error`, mostrar un aviso legible en el panel CRT y mantener operativa la navegación orbital.

### Rendimiento, estética y accesibilidad

- **CA-09:** _WHEN_ el usuario activa el conmutador de Modo Limpio, _THE system SHALL_ desactivar las capas de _scanlines_/efectos CRT y detener las animaciones orbitales continuas.
- **CA-10:** _IF_ el sistema operativo reporta `prefers-reduced-motion: reduce`, _THEN THE system SHALL_ iniciar en modo sin movimiento continuo por defecto.

### Entorno y validación

- **CA-11:** _WHEN_ se ejecuta la validación de datos en arranque o en tests, _THE system SHALL_ rechazar cualquier `tracks.json` que no cumpla el esquema (número distinto de 17 pistas o campos obligatorios ausentes).
- **CA-12:** _WHEN_ se levanta el entorno con `docker compose up --build`, _THE system SHALL_ servir la aplicación compilada mediante Nginx en el puerto configurado (`8080:80`) devolviendo `200 OK` en `/`.

## 5. Supuestos y riesgos conocidos

- La disponibilidad de `preview_url` en APIs externas puede variar o devolver `null`; el contrato de datos y la UI asumen el _fallback_ como camino normal, no como excepción.
- Los filtros CRT y el uso en portátiles con gráfica integrada exigen evitar animaciones CSS pesadas (`blur` intensivo o múltiples `requestAnimationFrame`).
