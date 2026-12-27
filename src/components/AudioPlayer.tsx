import type { KeyboardEvent } from "react";
import type { Track } from "../data/tracks.schema";
import type { Player } from "../state/usePlayer";
import { formatDuration } from "./format";
import { Icon, type IconName } from "./icons";
import { Notice } from "./Notice";
import { OfficialEmbed } from "./OfficialEmbed";
import { Panel } from "./Panel";
import styles from "./AudioPlayer.module.css";

type Provider = Track["audio"]["externalLinks"][number]["provider"];

const PROVIDER_NAMES: Record<Provider, string> = {
  spotify: "Spotify",
  youtube: "YouTube",
  apple_music: "Apple Music",
};

interface ControlProps {
  icon: IconName;
  label: string;
  /** Muestra el nombre junto al icono. */
  wide?: boolean;
  disabled?: boolean;
  onActivate: () => void;
}

/**
 * Con una pista elegida se usa solo aria-disabled: así el foco no se pierde al
 * cambiar de estado. Sin pista no hay foco que perder y se añade disabled.
 */
function Control({
  icon,
  label,
  wide = false,
  disabled = false,
  hasTrack,
  onActivate,
}: ControlProps & { hasTrack: boolean }) {
  return (
    <button
      type="button"
      className={wide ? `${styles.control} ${styles.main}` : styles.control}
      aria-label={label}
      disabled={disabled && !hasTrack}
      aria-disabled={disabled || undefined}
      title={label}
      onClick={() => {
        if (!disabled) onActivate();
      }}
    >
      <Icon name={icon} className={styles.icon} />
      {wide && label}
    </button>
  );
}

const isEmbedOpen = ({ state }: Player) => state.status === "embed_fallback" && state.embedOpen;

function embedControl(player: Player): ControlProps {
  return {
    icon: "embed",
    label: "Ver embed",
    disabled: !player.track?.audio.spotifyEmbedUrl || isEmbedOpen(player),
    onActivate: player.openEmbed,
  };
}

function mainControl(player: Player): ControlProps {
  const { state, track, play, pause } = player;
  if (state.status === "loading_preview" || state.status === "playing_preview") {
    return { icon: "pause", label: "Pausar", onActivate: pause };
  }
  if (track && track.audio.previewUrl === null) return embedControl(player);
  return { icon: "play", label: "Reproducir", disabled: !track, onActivate: play };
}

interface AudioPlayerProps {
  player: Player;
  /** Falso si no hay catálogo que recorrer. */
  hasTracks: boolean;
  /** Ventana abierta en el escritorio, o null. */
  view: string | null;
  /** Verdadero en el mapa: ahí el embed nunca se atenúa. */
  isMainView: boolean;
}

export function AudioPlayer({ player, hasTracks, view, isMainView }: AudioPlayerProps) {
  const { state, track, position, selectAdjacent, stop, reportEmbedFailure } = player;
  const hasTrack = track !== null;
  const embedOpen = isEmbedOpen(player);
  const canStop =
    embedOpen ||
    state.status === "loading_preview" ||
    state.status === "playing_preview" ||
    state.status === "paused";
  const reason = "reason" in state ? state.reason : null;
  const embedUrl = embedOpen ? track?.audio.spotifyEmbedUrl : null;

  // Escape detiene el sonido; si no hay nada que detener, cierra la ventana abierta.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !canStop) return;
    event.stopPropagation();
    stop();
  };

  return (
    <div onKeyDown={onKeyDown}>
      <Panel title="Reproductor">
        <Notice message={reason} />
        <div className={styles.controls}>
          <Control
            icon="previous"
            label="Anterior"
            disabled={!hasTracks}
            hasTrack={hasTrack}
            onActivate={() => selectAdjacent(-1)}
          />
          <Control {...mainControl(player)} hasTrack={hasTrack} wide />
          <Control
            icon="stop"
            label="Detener"
            disabled={!canStop}
            hasTrack={hasTrack}
            onActivate={stop}
          />
          <Control
            icon="next"
            label="Siguiente"
            disabled={!hasTracks}
            hasTrack={hasTrack}
            onActivate={() => selectAdjacent(1)}
          />
        </div>
        {position && (
          <p className={styles.time}>
            {formatDuration(position.currentMs)} /{" "}
            {position.durationMs === null ? "-:--" : formatDuration(position.durationMs)}
          </p>
        )}
        {/* Con preview, el control principal reproduce: el embed va aparte. */}
        {track?.audio.previewUrl && (
          <div className={styles.secondary}>
            <Control {...embedControl(player)} hasTrack={hasTrack} wide />
          </div>
        )}
        {track && (
          <ul className={styles.links}>
            {track.audio.externalLinks.map(({ provider, url }) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  Abrir en {PROVIDER_NAMES[provider]}
                </a>
              </li>
            ))}
          </ul>
        )}
        {/* key: un iframe nuevo por pista no ensucia el historial del navegador. */}
        {track && embedUrl && (
          <OfficialEmbed
            key={embedUrl}
            url={embedUrl}
            title={track.title}
            view={view}
            isMainView={isMainView}
            onFailure={reportEmbedFailure}
          />
        )}
      </Panel>
    </div>
  );
}
