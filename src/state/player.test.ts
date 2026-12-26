import { describe, expect, test } from "vitest";
import { loadTracksCatalog } from "../data/tracks.schema";
import {
  INITIAL_STATE,
  adjacentTrackId,
  createPlayerReducer,
  type PlayerEvent,
  type PlayerState,
  type PlayerStatus,
} from "./player";

// "stargazing" con preview; el resto del catálogo, sin ella.
const tracks = loadTracksCatalog().map((track, i) =>
  i === 0
    ? { ...track, audio: { ...track.audio, previewUrl: "https://example.com/preview" } }
    : track,
);
const WITH_PREVIEW = tracks[0]!.id;
const WITHOUT_PREVIEW = tracks[1]!.id;
const reducer = createPlayerReducer(tracks);

const STATES: Record<PlayerStatus, PlayerState> = {
  idle: { status: "idle", selectedTrackId: WITH_PREVIEW },
  loading_preview: { status: "loading_preview", selectedTrackId: WITH_PREVIEW },
  playing_preview: { status: "playing_preview", selectedTrackId: WITH_PREVIEW },
  paused: { status: "paused", selectedTrackId: WITH_PREVIEW },
  embed_fallback: {
    status: "embed_fallback",
    selectedTrackId: WITH_PREVIEW,
    reason: null,
    embedOpen: true,
  },
  error: { status: "error", selectedTrackId: WITH_PREVIEW, reason: "red" },
};
const ALL = Object.keys(STATES) as PlayerStatus[];
const FAILED: PlayerEvent = { type: "PREVIEW_FAILED", reason: "fallo" };

/** Destino de cada estado; los ausentes no deben cambiar. */
const TRANSITIONS: [PlayerEvent, Partial<Record<PlayerStatus, PlayerStatus>>][] = [
  [
    { type: "PLAY_PREVIEW" },
    {
      idle: "loading_preview",
      paused: "loading_preview",
      embed_fallback: "loading_preview",
      error: "loading_preview",
    },
  ],
  [{ type: "PREVIEW_READY" }, { loading_preview: "playing_preview" }],
  [{ type: "PAUSE_PREVIEW" }, { loading_preview: "paused", playing_preview: "paused" }],
  [
    FAILED,
    {
      loading_preview: "embed_fallback",
      playing_preview: "embed_fallback",
      paused: "embed_fallback",
      embed_fallback: "error",
    },
  ],
  [
    { type: "OPEN_EMBED_FALLBACK" },
    {
      idle: "embed_fallback",
      loading_preview: "embed_fallback",
      playing_preview: "embed_fallback",
      paused: "embed_fallback",
      error: "embed_fallback",
    },
  ],
  [
    { type: "RESET_PLAYER" },
    {
      loading_preview: "idle",
      playing_preview: "idle",
      paused: "idle",
      embed_fallback: "idle",
      error: "idle",
    },
  ],
];

describe("transiciones", () => {
  const cases = TRANSITIONS.flatMap(([event, targets]) =>
    ALL.map((from) => ({ event, name: event.type, from, to: targets[from] ?? from })),
  );

  test.each(cases)("$name: $from -> $to", ({ event, from, to }) => {
    const next = reducer(STATES[from], event);
    expect(next.status).toBe(to);
    expect(next.selectedTrackId).toBe(WITH_PREVIEW);
    if (from === to) expect(next).toBe(STATES[from]);
  });

  test.each(ALL)("BOOT_COMPLETE desde %s vuelve al estado inicial", (from) => {
    expect(reducer(STATES[from], { type: "BOOT_COMPLETE" })).toEqual(INITIAL_STATE);
  });

  test("sin pista seleccionada, ningún evento salvo SELECT_TRACK cambia nada", () => {
    for (const [event] of TRANSITIONS) expect(reducer(INITIAL_STATE, event)).toBe(INITIAL_STATE);
  });

  test("un fallo conserva su motivo en el fallback y en el error", () => {
    expect(reducer(STATES.loading_preview, FAILED)).toMatchObject({ reason: "fallo" });
    expect(reducer(STATES.embed_fallback, FAILED)).toMatchObject({ reason: "fallo" });
  });
});

describe("embed bajo demanda", () => {
  const closed: PlayerState = {
    status: "embed_fallback",
    selectedTrackId: WITHOUT_PREVIEW,
    reason: null,
    embedOpen: false,
  };

  test("solo OPEN_EMBED_FALLBACK lo abre", () => {
    expect(reducer(closed, { type: "OPEN_EMBED_FALLBACK" })).toEqual({ ...closed, embedOpen: true });
    for (const type of ["PLAY_PREVIEW", "PAUSE_PREVIEW", "PREVIEW_READY"] as const) {
      expect(reducer(closed, { type })).toBe(closed);
    }
  });

  test("si falla la preview se ofrece cerrado", () => {
    expect(reducer(STATES.loading_preview, FAILED)).toMatchObject({ embedOpen: false });
  });

  test("cerrado no puede fallar", () => {
    expect(reducer(closed, FAILED)).toBe(closed);
  });

  test("no se abre si la pista no tiene embed", () => {
    const withoutEmbed = createPlayerReducer(
      tracks.map((track) => ({ ...track, audio: { ...track.audio, spotifyEmbedUrl: null } })),
    );
    expect(withoutEmbed(closed, { type: "OPEN_EMBED_FALLBACK" })).toBe(closed);
  });
});

describe("SELECT_TRACK", () => {
  test.each(ALL)("desde %s, una pista sin preview ofrece embed y enlaces sin motivo de error", (from) => {
    expect(reducer(STATES[from], { type: "SELECT_TRACK", trackId: WITHOUT_PREVIEW })).toEqual({
      status: "embed_fallback",
      selectedTrackId: WITHOUT_PREVIEW,
      reason: null,
      embedOpen: false,
    });
  });

  test("una pista con preview espera en idle, sin reproducirse sola", () => {
    expect(reducer(INITIAL_STATE, { type: "SELECT_TRACK", trackId: WITH_PREVIEW })).toEqual({
      status: "idle",
      selectedTrackId: WITH_PREVIEW,
    });
  });

  test.each([WITH_PREVIEW, "no-existe"])("ignora la pista ya activa o desconocida: %s", (trackId) => {
    const state = STATES.playing_preview;
    expect(reducer(state, { type: "SELECT_TRACK", trackId })).toBe(state);
  });

  test("PLAY_PREVIEW no hace nada en una pista sin preview", () => {
    const state: PlayerState = { status: "idle", selectedTrackId: WITHOUT_PREVIEW };
    expect(reducer(state, { type: "PLAY_PREVIEW" })).toBe(state);
  });
});

describe("adjacentTrackId", () => {
  const id = (order: number) => tracks[order - 1]!.id;

  test.each([
    [1, 1, 2],
    [17, 1, 1],
    [2, -1, 1],
    [1, -1, 17],
  ] as const)("desde la %i con paso %i va a la %i", (from, step, to) => {
    expect(adjacentTrackId(tracks, id(from), step)).toBe(id(to));
  });

  test("sin selección empieza por la primera o la última", () => {
    expect(adjacentTrackId(tracks, null, 1)).toBe(id(1));
    expect(adjacentTrackId(tracks, null, -1)).toBe(id(17));
  });

  test("sin pistas devuelve null", () => {
    expect(adjacentTrackId([], null, 1)).toBeNull();
  });
});
