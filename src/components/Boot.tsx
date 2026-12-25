import { useEffect } from "react";
import { ParkEmblem } from "./icons";
import styles from "./Boot.module.css";

/** Duración total del arranque; las líneas terminan de aparecer antes. */
const BOOT_DURATION_MS = 2600;

const BOOT_LINES = [
  "BIOS v1.7",
  "Memoria: 640K ... OK",
  "Montando /escritorio ... OK",
  "Calibrando sistema orbital ... OK",
  "Iniciando escritorio",
];

interface BootProps {
  /** Debe ser estable entre renders: si cambia, se reinicia el temporizador. */
  onDone: () => void;
}

export function Boot({ onDone }: BootProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, BOOT_DURATION_MS);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDone();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onDone]);

  return (
    <main className={styles.boot} aria-label="Arranque de ASTRO-OS">
      <ParkEmblem className={styles.emblem} />
      <h1 className={styles.title}>ASTRO-OS</h1>
      <div className={styles.log}>
        {BOOT_LINES.map((line, i) => (
          <p key={line} className={styles.line} style={{ animationDelay: `${i * 400}ms` }}>
            {line}
          </p>
        ))}
      </div>
      <button type="button" className={styles.skip} onClick={onDone} autoFocus>
        Saltar (Esc)
      </button>
    </main>
  );
}
