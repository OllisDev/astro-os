# Contrato de UI, accesibilidad y rendimiento CRT

- **Escritorio y carpetas:** la barra de tareas y las carpetas son vistas ligeras dentro del MVP; no se admite arrastrar ventanas con física compleja ni múltiples instancias superpuestas sin límite.
- **Teclado y foco:** todos los planetas SVG y carpetas deben ser alcanzables con `Tab` y activables con `Enter`/`Space`, con `outline` visible de alto contraste (`2px solid` sobre `#050806`, offset mínimo `2px`).
- **Modo Limpio / `prefers-reduced-motion`:** desactiva `scanlines`, animaciones orbitales continuas y filtros `backdrop-filter`/`blur`.
- **Presupuesto de render:** evitar más de un bucle de animación activo y mantener el DOM de telemetría desacoplado del SVG.
- **Paleta de colores:**
  - Fondos y capas: `#050806` (base), `#0b140f` (superficie/panel) y bordes apagados en verde oscuro (`rgba(142, 245, 179, 0.25)`).
  - Tinta principal: fósforo verde de alto contraste (`#8ef5b3` o equivalente ≥ 4.5:1 sobre `#050806`/`#0b140f`).
  - Alertas: ámbar/rojo reservado solo a estados de error o aviso.
- **Pareja tipográfica:**
  - Cabecera y títulos de carpeta: _display_ retro/inspirada en _Astroworld_ con _fallback_ seguro (`"Rubik Glitch", "Syne", "Impact", sans-serif`), sin exigir fuentes comerciales sin licencia.
  - Consola, rutas y telemetría: monoespaciada con cifras tabulares (`font-variant-numeric: tabular-nums`).
- **Composición de escritorio:** rejilla asimétrica con cabecera de sistema, panel lateral o zona de telemetría reservada e iconos SVG/CSS propios (sin depender de ASCII crudo como `(o)`, `[=]` o `[x]`), respetando siempre `Modo Limpio` y `prefers-reduced-motion`.
