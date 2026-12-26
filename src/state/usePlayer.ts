import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { Track } from "../data/tracks.schema";
import { INITIAL_STATE, adjacentTrackId, createPlayerReducer } from "./player";

/** Espera máxima antes de dar por fallida una preview o un embed. */
export const LOAD_TIMEOUT_MS = 10_000;

const PREVIEW_FAILED = "No se pudo cargar la preview.";

export interface PlaybackPosition {
  currentMs: number;
  /** null mientras el navegador no conoce la duración. */
  durationMs: number | null;
}

/** Une la máquina de estados con un único elemento <audio>, creado al reproducir. */
export function usePlayer(tracks: readonly Track[]) {
  const reducer = useMemo(() => createPlayerReducer(tracks), [tracks]);
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const [position, setPosition] = useState<PlaybackPosition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timeoutRef = useRef<number | undefined>(undefined);
  const track = tracks.find(({ id }) => id === state.selectedTrackId) ?? null;

  /** Detiene y descarga el audio. Sus eventos tardíos dejan de tener efecto. */
  const releaseAudio = useCallback(() => {
    window.clearTimeout(timeoutRef.current);
    const audio = audioRef.current;
    if (!audio) return;
    audioRef.current = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    setPosition(null);
  }, []);

  // El escritorio se monta justo cuando termina el arranque.
  useEffect(() => {
    dispatch({ type: "BOOT_COMPLETE" });
    return releaseAudio;
  }, [releaseAudio]);

  const fail = (reason: string) => {
    releaseAudio();
    dispatch({ type: "PREVIEW_FAILED", reason });
  };

  const stop = () => {
    releaseAudio();
    dispatch({ type: "RESET_PLAYER" });
  };

  // Los eventos del propio <audio> mueven la máquina, así que también se
  // reflejan las pausas hechas con las teclas multimedia del sistema.
  const createAudio = (url: string) => {
    const audio = new Audio(url);
    audioRef.current = audio;
    const on = (type: string, handler: () => void) =>
      audio.addEventListener(type, () => {
        if (audioRef.current === audio) handler();
      });

    on("play", () => {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => fail(PREVIEW_FAILED), LOAD_TIMEOUT_MS);
      dispatch({ type: "PLAY_PREVIEW" });
    });
    on("playing", () => {
      window.clearTimeout(timeoutRef.current);
      dispatch({ type: "PREVIEW_READY" });
    });
    on("pause", () => {
      window.clearTimeout(timeoutRef.current);
      dispatch({ type: "PAUSE_PREVIEW" });
    });
    on("timeupdate", () =>
      setPosition({
        currentMs: audio.currentTime * 1000,
        durationMs: Number.isFinite(audio.duration) ? audio.duration * 1000 : null,
      }),
    );
    on("ended", stop);
    on("error", () => fail(PREVIEW_FAILED));
    return audio;
  };

  const play = () => {
    if (!track?.audio.previewUrl) return;
    const audio = audioRef.current ?? createAudio(track.audio.previewUrl);
    audio.play().catch((error: unknown) => {
      // AbortError solo indica que se pausó antes de empezar a sonar.
      const aborted = error instanceof DOMException && error.name === "AbortError";
      if (audioRef.current === audio && !aborted) fail(PREVIEW_FAILED);
    });
  };

  const select = (trackId: string) => {
    if (trackId === state.selectedTrackId) return;
    // Contrato: el audio anterior se limpia antes de actualizar la telemetría.
    releaseAudio();
    dispatch({ type: "SELECT_TRACK", trackId });
  };

  const selectAdjacent = (step: 1 | -1) => {
    const trackId = adjacentTrackId(tracks, state.selectedTrackId, step);
    if (trackId) select(trackId);
  };

  return {
    state,
    track,
    position,
    select,
    selectAdjacent,
    play,
    pause: () => audioRef.current?.pause(),
    stop,
    openEmbed: () => {
      releaseAudio();
      dispatch({ type: "OPEN_EMBED_FALLBACK" });
    },
    reportEmbedFailure: useCallback(
      (reason: string) => dispatch({ type: "PREVIEW_FAILED", reason }),
      [],
    ),
  };
}

export type Player = ReturnType<typeof usePlayer>;
