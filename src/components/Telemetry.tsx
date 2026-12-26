import type { Track } from "../data/tracks.schema";
import { formatDuration, formatOrder } from "./format";
import { Panel } from "./Panel";
import styles from "./Telemetry.module.css";

interface TelemetryProps {
  track: Track | null;
  total: number;
}

/** Solo recibe la pista elegida: no conoce el mapa ni su SVG. */
export function Telemetry({ track, total }: TelemetryProps) {
  return (
    <div aria-live="polite" aria-atomic="true">
      {track ? (
        <Panel
          title="Telemetría"
          rows={[
            ["Orden", `${formatOrder(track.order)} / ${total}`],
            ["Duración", formatDuration(track.durationMs)],
            ["Sector", track.telemetry.sector],
            ["Coordenadas", track.telemetry.coordinates],
            ["Estado", "En espera"],
            ["Preview", track.audio.previewUrl ? "Disponible" : "No disponible"],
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
