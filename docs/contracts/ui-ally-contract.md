# Contrato de UI, accesibilidad y rendimiento CRT

- **Escritorio y carpetas:** la barra de tareas y las carpetas son vistas ligeras dentro del MVP; no se admite arrastrar ventanas con física compleja ni múltiples instancias superpuestas sin límite.
- **Teclado y foco:** todos los planetas SVG y carpetas deben ser alcanzables con `Tab` y activables con `Enter`/`Space`, con `outline` visible de alto contraste.
- **Modo Limpio / `prefers-reduced-motion`:** desactiva `scanlines`, animaciones orbitales continuas y filtros `backdrop-filter`/`blur`.
- **Presupuesto de render:** evitar más de un bucle de animación activo y mantener el DOM de telemetría desacoplado del SVG.
