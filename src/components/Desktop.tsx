import { useCallback, useEffect, useRef, useState } from "react";
import { Folder } from "./Folder";
import { FOLDERS, type FolderData } from "./folders";
import { Icon, ParkEmblem } from "./icons";
import styles from "./Desktop.module.css";

interface DesktopProps {
  cleanMode: boolean;
  onToggleCleanMode: () => void;
}

export function Desktop({ cleanMode, onToggleCleanMode }: DesktopProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const openFolder = FOLDERS.find((folder) => folder.id === openId);

  // El botón de salto desaparece con Boot: sin esto el foco se perdería.
  useEffect(() => {
    mainRef.current?.focus();
  }, []);

  const closeFolder = useCallback(() => {
    setOpenId(null);
    openerRef.current?.focus();
  }, []);

  const activate = (folder: FolderData, button: HTMLButtonElement) => {
    if (folder.disabled) {
      setNotice(folder.emptyMessage);
      return;
    }
    setNotice(null);
    openerRef.current = button;
    setOpenId(folder.id);
  };

  return (
    <div className={styles.console}>
      <header className={styles.header}>
        <h1 className={styles.brand}>ASTRO-OS</h1>
        <p className={styles.tagline}>Consola del parque orbital</p>
      </header>

      <main ref={mainRef} tabIndex={-1} className={styles.desktop} aria-label="Escritorio">
        <ul className={styles.icons}>
          {FOLDERS.map((folder) => (
            <li key={folder.id}>
              {/* aria-disabled y no disabled: debe seguir siendo alcanzable con Tab. */}
              <button
                type="button"
                className={styles.launcher}
                aria-disabled={folder.disabled}
                aria-expanded={folder.disabled ? undefined : folder.id === openId}
                onClick={(event) => activate(folder, event.currentTarget)}
              >
                <Icon name={folder.icon} className={styles.icon} />
                {folder.name}
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.stage}>
          <ParkEmblem className={styles.emblem} />
          <div role="status">
            {notice && (
              <p className={styles.notice}>
                <Icon name="alert" className={styles.noticeIcon} />
                {notice}
              </p>
            )}
          </div>
          {openFolder && <Folder folder={openFolder} onClose={closeFolder} />}
        </div>
      </main>

      <aside className={styles.status} aria-label="Estado y telemetría">
        <section>
          <h2 className={styles.panelTitle}>Estado del sistema</h2>
          <dl className={styles.readout}>
            <div>
              <dt>Pantalla</dt>
              <dd>{cleanMode ? "Limpia" : "CRT"}</dd>
            </div>
            <div>
              <dt>Mapa orbital</dt>
              <dd>Sin señal</dd>
            </div>
            <div>
              <dt>Elementos</dt>
              <dd>{openFolder ? openFolder.items.length : "--"}</dd>
            </div>
          </dl>
        </section>
        <section>
          <h2 className={styles.panelTitle}>Telemetría</h2>
          <p className={styles.idle}>Sin pista seleccionada.</p>
        </section>
      </aside>

      <footer className={styles.taskbar} aria-label="Barra de tareas">
        <span className={styles.path}>
          /escritorio{openFolder && `/${openFolder.name.toLowerCase()}`}
        </span>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={cleanMode}
          onClick={onToggleCleanMode}
        >
          <span className={styles.switch} aria-hidden="true" />
          Modo Limpio
        </button>
      </footer>
    </div>
  );
}
