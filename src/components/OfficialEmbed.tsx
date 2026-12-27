import { useEffect, useRef, useState } from "react";
import styles from "./AudioPlayer.module.css";

/** Amplio a propósito: el embed es pesado y una conexión lenta no es un fallo. */
const EMBED_TIMEOUT_MS = 20_000;

const EMBED_FAILED = "El embed oficial no responde. Usa el enlace externo.";

interface OfficialEmbedProps {
  url: string;
  title: string;
  view: string | null;
  isMainView: boolean;
  onFailure: (reason: string) => void;
}

/**
 * Embed de Spotify. Su evento `load` salta aunque esté bloqueado, así que se
 * espera al mensaje que envía cuando de verdad ha arrancado. Ese mensaje solo
 * descarta el fallo: nunca inicia la reproducción.
 */
export function OfficialEmbed({ url, title, view, isMainView, onFailure }: OfficialEmbedProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  // Se atenúa al pasar a otra vista. No se desmonta: cortaría la música.
  const [openedIn] = useState(view);
  const discreet = !isMainView && view !== openedIn;

  useEffect(() => {
    const timeout = window.setTimeout(() => onFailure(EMBED_FAILED), EMBED_TIMEOUT_MS);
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
    <div className={styles.frame} data-discreet={discreet}>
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
