import type { Track } from "../data/tracks.schema";

/** Estados y eventos de docs/contracts/player-state-contract.md. */
export type PlayerState =
  | { status: "idle"; selectedTrackId: string | null }
  | { status: "loading_preview" | "playing_preview" | "paused"; selectedTrackId: string }
  /**
   * Se ofrecen embed y enlaces, pero el embed solo se carga si el usuario lo
   * abre. `reason` es null si la pista simplemente no tiene preview.
   */
  | { status: "embed_fallback"; selectedTrackId: string; reason: string | null; embedOpen: boolean }
  | { status: "error"; selectedTrackId: string; reason: string };

export type PlayerStatus = PlayerState["status"];

export type PlayerEvent =
  | { type: "BOOT_COMPLETE" }
  | { type: "SELECT_TRACK"; trackId: string }
  | { type: "PLAY_PREVIEW" }
  | { type: "PAUSE_PREVIEW" }
  | { type: "PREVIEW_READY" }
  | { type: "PREVIEW_FAILED"; reason: string }
  | { type: "OPEN_EMBED_FALLBACK" }
  | { type: "RESET_PLAYER" };

export const INITIAL_STATE: PlayerState = { status: "idle", selectedTrackId: null };

/**
 * Transiciones puras del reproductor. Un evento que no procede en el estado
 * actual devuelve ese mismo estado.
 */
export function createPlayerReducer(tracks: readonly Track[]) {
  const findTrack = (id: string | null) => tracks.find((track) => track.id === id);

  return function playerReducer(state: PlayerState, event: PlayerEvent): PlayerState {
    if (event.type === "BOOT_COMPLETE") return INITIAL_STATE;

    if (event.type === "SELECT_TRACK") {
      const track = findTrack(event.trackId);
      if (!track || track.id === state.selectedTrackId) return state;
      return track.audio.previewUrl === null
        ? { status: "embed_fallback", selectedTrackId: track.id, reason: null, embedOpen: false }
        : { status: "idle", selectedTrackId: track.id };
    }

    const { selectedTrackId } = state;
    if (selectedTrackId === null) return state;

    switch (event.type) {
      case "PLAY_PREVIEW":
        if (state.status === "loading_preview" || state.status === "playing_preview") return state;
        if (!findTrack(selectedTrackId)?.audio.previewUrl) return state;
        return { status: "loading_preview", selectedTrackId };

      case "PREVIEW_READY":
        return state.status === "loading_preview"
          ? { status: "playing_preview", selectedTrackId }
          : state;

      case "PAUSE_PREVIEW":
        return state.status === "loading_preview" || state.status === "playing_preview"
          ? { status: "paused", selectedTrackId }
          : state;

      case "PREVIEW_FAILED":
        // Falla la preview: queda el embed. Falla también el embed: error.
        if (state.status === "embed_fallback") {
          return state.embedOpen
            ? { status: "error", selectedTrackId, reason: event.reason }
            : state;
        }
        return state.status === "idle" || state.status === "error"
          ? state
          : { status: "embed_fallback", selectedTrackId, reason: event.reason, embedOpen: false };

      case "OPEN_EMBED_FALLBACK":
        if (state.status === "embed_fallback" && state.embedOpen) return state;
        if (!findTrack(selectedTrackId)?.audio.spotifyEmbedUrl) return state;
        return { status: "embed_fallback", selectedTrackId, reason: null, embedOpen: true };

      case "RESET_PLAYER":
        return state.status === "idle" ? state : { status: "idle", selectedTrackId };
    }
  };
}

/** Pista vecina en orden circular; sin selección, la primera o la última. */
export function adjacentTrackId(
  tracks: readonly Track[],
  currentId: string | null,
  step: 1 | -1,
): string | null {
  const current = tracks.findIndex((track) => track.id === currentId);
  const start = current === -1 && step === -1 ? 0 : current;
  return tracks[(start + step + tracks.length) % tracks.length]?.id ?? null;
}
