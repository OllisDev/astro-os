import { z } from "zod";
import tracksJson from "./tracks.json";

export const TrackSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().min(1).max(17),
  title: z.string().min(1),
  durationMs: z.number().int().positive(),
  orbit: z.object({
    radius: z.number().positive(),
    speed: z.number().nonnegative(),
    angleOffsetDeg: z.number().min(0).max(360),
    color: z.string().min(1),
    hasRings: z.boolean(),
  }),
  audio: z.object({
    previewUrl: z.string().url().nullable(),
    spotifyEmbedUrl: z.string().url().nullable(),
    externalLinks: z
      .array(
        z.object({
          provider: z.enum(["spotify", "youtube", "apple_music"]),
          url: z.string().url(),
        }),
      )
      .min(1),
  }),
  telemetry: z.object({
    sector: z.string().min(1),
    coordinates: z.string().min(1),
    notes: z.string().min(1),
  }),
});

export const TracksCatalogSchema = z
  .array(TrackSchema)
  .length(17)
  .refine(
    (tracks) => new Set(tracks.map((t) => t.order)).size === 17,
    "Los valores de order deben ser únicos del 1 al 17",
  );

export type Track = z.infer<typeof TrackSchema>;
export type TracksCatalog = z.infer<typeof TracksCatalogSchema>;

/** Valida el catálogo y lanza un error explícito si incumple el contrato. */
export function loadTracksCatalog(data: unknown = tracksJson): TracksCatalog {
  const result = TracksCatalogSchema.safeParse(data);
  if (!result.success) {
    throw new Error(
      `tracks.json no cumple el contrato:\n${z.prettifyError(result.error)}`,
      { cause: result.error },
    );
  }
  return result.data;
}
