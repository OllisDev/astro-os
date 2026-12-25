# Contrato de datos — Catálogo de pistas (`tracks.json`)

## Reglas obligatorias

- El catálogo debe contener **exactamente 17 pistas**, con `order` único del `1` al `17`.
- `audio.previewUrl` acepta `string | null` (nunca se asume disponibilidad de preview).
- Toda pista debe incluir al menos un enlace válido en `externalLinks`, tenga o no embed. `audio.spotifyEmbedUrl` es opcional en valor (`string | null`) y no sustituye a ese enlace.
- Las coordenadas orbitales son ficticias y no representan datos científicos.

## Esquema de referencia (Zod)

```ts
import { z } from "zod";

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
```
