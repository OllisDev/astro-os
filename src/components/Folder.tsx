import { useEffect, useRef } from "react";
import type { FolderData } from "./folders";
import styles from "./Folder.module.css";

interface FolderProps {
  folder: FolderData;
  onClose: () => void;
}

export function Folder({ folder, onClose }: FolderProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  // Al abrir otra carpeta se reutiliza la ventana, así que el foco vuelve a ella.
  useEffect(() => {
    closeRef.current?.focus();
  }, [folder.id]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <section className={styles.window} aria-labelledby="folder-title">
      <header className={styles.titleBar}>
        <h2 id="folder-title" className={styles.title}>
          {folder.name}
        </h2>
        <button ref={closeRef} type="button" onClick={onClose}>
          Cerrar (Esc)
        </button>
      </header>
      {folder.items.length === 0 ? (
        <p>{folder.emptyMessage}</p>
      ) : (
        <ul className={styles.items}>
          {folder.items.map((item) => (
            <li key={item.name}>
              <details>
                <summary>{item.name}</summary>
                <p>{item.content}</p>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
