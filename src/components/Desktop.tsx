import { useCallback, useEffect, useRef, useState } from "react";
import type { Track } from "../data/tracks.schema";
import { usePlayer } from "../state/usePlayer";
import { AudioPlayer } from "./AudioPlayer";
import { Folder } from "./Folder";
import { FOLDERS } from "./folders";
import { Icon, ParkEmblem, type IconName } from "./icons";
import { Notice } from "./Notice";
import { OrbitalMap } from "./OrbitalMap";
import { Panel } from "./Panel";
import { Telemetry } from "./Telemetry";
import { Window } from "./Window";
import styles from "./Desktop.module.css";

interface Launcher {
  id: string;
  name: string;
  icon: IconName;
}

const MAP: Launcher = { id: "orbital-map", name: "Mapa Orbital 2D", icon: "orbit" };
const LAUNCHERS: Launcher[] = [MAP, ...FOLDERS];

const NO_TRACKS: Track[] = [];

interface DesktopProps {
  /** null si el catálogo no superó la validación: el mapa queda inactivo. */
  tracks: Track[] | null;
  cleanMode: boolean;
  onToggleCleanMode: () => void;
}

export function Desktop({ tracks, cleanMode, onToggleCleanMode }: DesktopProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const player = usePlayer(tracks ?? NO_TRACKS);
  const mainRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const openLauncher = LAUNCHERS.find((launcher) => launcher.id === openId);
  const openFolder = FOLDERS.find((folder) => folder.id === openId);
  const mapTracks = openId === MAP.id ? tracks : null;
  const isDisabled = (launcher: Launcher) => launcher === MAP && !tracks;

  // El botón de salto desaparece con Boot: sin esto el foco se perdería.
  useEffect(() => {
    mainRef.current?.focus();
  }, []);

  const closeWindow = useCallback(() => {
    setOpenId(null);
    openerRef.current?.focus();
  }, []);

  const activate = (launcher: Launcher, button: HTMLButtonElement) => {
    if (isDisabled(launcher)) {
      setNotice("Mapa orbital no disponible: el catálogo de pistas no es válido.");
      return;
    }
    setNotice(null);
    openerRef.current = button;
    setOpenId(launcher.id);
  };

  return (
    <div className={styles.console}>
      <header className={styles.header}>
        <h1 className={styles.brand}>ASTRO-OS</h1>
        <p className={styles.tagline}>Consola del parque orbital</p>
      </header>

      <main ref={mainRef} tabIndex={-1} className={styles.desktop} aria-label="Escritorio">
        <ul className={styles.icons}>
          {LAUNCHERS.map((launcher) => (
            <li key={launcher.id}>
              {/* aria-disabled y no disabled: debe seguir siendo alcanzable con Tab. */}
              <button
                type="button"
                className={styles.launcher}
                aria-disabled={isDisabled(launcher) || undefined}
                aria-expanded={isDisabled(launcher) ? undefined : launcher.id === openId}
                onClick={(event) => activate(launcher, event.currentTarget)}
              >
                <Icon name={launcher.icon} className={styles.icon} />
                {launcher.name}
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.stage}>
          {!mapTracks && <ParkEmblem className={styles.emblem} />}
          <Notice message={notice} />
          {openFolder && <Folder folder={openFolder} onClose={closeWindow} />}
          {mapTracks && (
            <Window title={MAP.name} onClose={closeWindow} wide>
              <OrbitalMap
                tracks={mapTracks}
                selectedId={player.state.selectedTrackId}
                onSelect={player.select}
                cleanMode={cleanMode}
              />
            </Window>
          )}
        </div>
      </main>

      <aside className={styles.status} aria-label="Estado, telemetría y reproductor">
        <Panel
          title="Estado del sistema"
          rows={[
            ["Pantalla", cleanMode ? "Limpia" : "CRT"],
            ["Mapa orbital", tracks ? "En línea" : "Sin señal"],
            ["Elementos", openFolder?.items.length ?? mapTracks?.length ?? "--"],
          ]}
        />
        <Telemetry
          track={player.track}
          total={tracks?.length ?? 0}
          state={player.state}
        />
        <AudioPlayer
          player={player}
          hasTracks={tracks !== null}
          view={openId}
          isMainView={openId === MAP.id}
        />
      </aside>

      <footer className={styles.taskbar} aria-label="Barra de tareas">
        <span className={styles.path}>
          /escritorio{openLauncher && `/${openLauncher.name.toLowerCase().replaceAll(" ", "-")}`}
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
