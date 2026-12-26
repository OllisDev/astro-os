# Contrato de estado — Reproductor desacoplado

## Estados permitidos

- `idle`: sin reproducción activa ni pista cargando.
- `loading_preview`: solicitando audio en `<audio>` HTML5.
- `playing_preview`: reproduciendo preview local/remota con control propio.
- `paused`: preview pausada manteniendo `selectedTrackId`.
- `embed_fallback`: sin preview o bloqueada; se muestran los enlaces externos y se ofrece el embed oficial, que solo se carga cuando el usuario lo pide (`OPEN_EMBED_FALLBACK`).
- `error`: fallo irrecuperable de red/bloqueador con mensaje legible y navegación intacta.

## Eventos válidos

- `BOOT_COMPLETE`
- `SELECT_TRACK(trackId)`
- `PLAY_PREVIEW`
- `PAUSE_PREVIEW`
- `PREVIEW_READY`
- `PREVIEW_FAILED(reason)`
- `OPEN_EMBED_FALLBACK`
- `RESET_PLAYER`

## Invariantes

- Cambiar de pista (`SELECT_TRACK`) detiene y limpia cualquier `<audio>` previo antes de actualizar la telemetría.
- El componente de _embed_ oficial **no** puede disparar transiciones automáticas de `playing_preview` ni bloquear el foco del mapa SVG.
