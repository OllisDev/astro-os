import type { Track } from "../data/tracks.schema";
import type { PlayerState, PlayerStatus } from "../state/player";
import { formatDuration, formatOrder } from "./format";
import { Panel } from "./Panel";
import styles from "./Telemetry.module.css";

const STATUS_LABELS: Record<PlayerStatus, string> = {
  idle: "En espera",
  loading_preview: "Cargando preview",
  playing_preview: "Reproduciendo",
  paused: "En pausa",
  embed_fallback: "Embed oficial",
  error: "Error de audio",
};

function statusLabel(state: PlayerState, track: Track): string {
  if (state.status === "embed_fallback" && !state.embedOpen) {
    return track.audio.spotifyEmbedUrl === null ? "Enlaces externos" : "Embed disponible";
  }
  return STATUS_LABELS[state.status];
}

function previewLabel(state: PlayerState, track: Track): string {
  if (track.audio.previewUrl === null) return "No disponible";
  const failed = state.status === "embed_fallback" && state.reason !== null;
  return failed ? "Fallida" : "Disponible";
}

interface TelemetryProps {
  track: Track | null;
  total: number;
  state: PlayerState;
}

/** Solo recibe la pista elegida: no conoce el mapa ni su SVG. */
export function Telemetry({ track, total, state }: TelemetryProps) {
  return (
    <div aria-live="polite">
      {track ? (
        <Panel
          title="Telemetría"
          rows={[
            ["Orden", `${formatOrder(track.order)} / ${total}`],
            ["Duración", formatDuration(track.durationMs)],
            ["Sector", track.telemetry.sector],
            ["Coordenadas", track.telemetry.coordinates],
            ["Estado", statusLabel(state, track)],
            ["Preview", previewLabel(state, track)],
          ]}
        >
          <p className={styles.track}>{track.title}</p>
          <p className={styles.notes}>{track.telemetry.notes}</p>
        </Panel>
      ) : (
        <Panel title="Telemetría">
          <p className={styles.notes}>Sin pista seleccionada.</p>
        </Panel>
      )}
    </div>
  );
}
