import { useEffect, useRef, type ReactNode } from "react";
import styles from "./Window.module.css";

interface WindowProps {
  title: string;
  onClose: () => void;
  /** Ocupa todo el ancho del escritorio en lugar del de lectura. */
  wide?: boolean;
  children: ReactNode;
}

/** Ventana del escritorio: recibe el foco al abrirse y se cierra con Escape. */
export function Window({ title, onClose, wide = false, children }: WindowProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  // El título identifica la ventana: si cambia, es que se ha abierto otra.
  useEffect(() => {
    closeRef.current?.focus();
  }, [title]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <section
      className={wide ? styles.window : `${styles.window} ${styles.reading}`}
      aria-labelledby="window-title"
    >
      <header className={styles.titleBar}>
        <h2 id="window-title" className={styles.title}>
          {title}
        </h2>
        <button ref={closeRef} type="button" onClick={onClose}>
          Cerrar (Esc)
        </button>
      </header>
      {children}
    </section>
  );
}
