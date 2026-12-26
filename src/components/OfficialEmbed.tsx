import { useEffect, useRef } from "react";
import { LOAD_TIMEOUT_MS } from "../state/usePlayer";
import styles from "./AudioPlayer.module.css";

const EMBED_FAILED = "El embed oficial no responde. Usa el enlace externo.";

interface OfficialEmbedProps {
  url: string;
  title: string;
  onFailure: (reason: string) => void;
}

/**
 * Embed de Spotify. Su evento `load` salta aunque esté bloqueado, así que se
 * espera al mensaje que envía cuando de verdad ha arrancado. Ese mensaje solo
 * descarta el fallo: nunca inicia la reproducción.
 */
export function OfficialEmbed({ url, title, onFailure }: OfficialEmbedProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => onFailure(EMBED_FAILED), LOAD_TIMEOUT_MS);
    const onMessage = (event: MessageEvent) => {
      if (event.source === frameRef.current?.contentWindow) window.clearTimeout(timeout);
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("message", onMessage);
    };
  }, [onFailure]);

  return (
    <div className={styles.frame}>
      <iframe
        ref={frameRef}
        className={styles.embed}
        src={url}
        title={`Reproductor oficial de Spotify: ${title}`}
        allow="encrypted-media; fullscreen"
      />
    </div>
  );
}
