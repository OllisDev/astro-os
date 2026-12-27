export interface Point {
  x: number;
  y: number;
}

/** Arriba y abajo, además de centrada, puede extenderse hacia un solo lado. */
export type LabelSide =
  | "top"
  | "top-left"
  | "top-right"
  | "bottom"
  | "bottom-left"
  | "bottom-right"
  | "left"
  | "right";

interface LabelRequest {
  /** Planeta al que pertenece la etiqueta. */
  planet: Point;
  /** Centros de los demás planetas. */
  others: readonly Point[];
  planetRadius: number;
  width: number;
  height: number;
  /** Del centro del planeta al borde de la etiqueta. */
  gap: number;
  /** Medio ancho y medio alto del mapa, con el origen en el centro. */
  bounds: Point;
  /** Lado que ocupa ahora: se conserva mientras no haya otro mejor. */
  current?: LabelSide | undefined;
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/**
 * Elige el lado del planeta donde la etiqueta tapa menos planetas. A igualdad
 * se queda donde está o, si es nueva, sale hacia fuera, donde hay más hueco.
 */
export function placeLabel(request: LabelRequest): Point & { side: LabelSide } {
  const { planet, others, planetRadius, width, height, gap, bounds, current } = request;
  const limitX = bounds.x - width / 2;
  const limitY = bounds.y - height / 2;
  const topY = planet.y - gap - height / 2;
  const bottomY = planet.y + gap + height / 2;
  const x = clamp(planet.x, limitX);
  const leftX = clamp(planet.x + planetRadius - width / 2, limitX);
  const rightX = clamp(planet.x - planetRadius + width / 2, limitX);
  const positions: Record<LabelSide, Point> = {
    top: { x, y: topY },
    "top-left": { x: leftX, y: topY },
    "top-right": { x: rightX, y: topY },
    bottom: { x, y: bottomY },
    "bottom-left": { x: leftX, y: bottomY },
    "bottom-right": { x: rightX, y: bottomY },
    left: { x: planet.x - gap - width / 2, y: clamp(planet.y, limitY) },
    right: { x: planet.x + gap + width / 2, y: clamp(planet.y, limitY) },
  };

  const covered = ({ x, y }: Point) => {
    if (Math.abs(x) > limitX || Math.abs(y) > limitY) return Infinity;
    return others.filter((other) => {
      const dx = Math.max(Math.abs(other.x - x) - width / 2, 0);
      const dy = Math.max(Math.abs(other.y - y) - height / 2, 0);
      return Math.hypot(dx, dy) < planetRadius;
    }).length;
  };

  const [outY, inY] = planet.y < 0 ? (["top", "bottom"] as const) : (["bottom", "top"] as const);
  const [outX, inX] = planet.x < 0 ? (["left", "right"] as const) : (["right", "left"] as const);
  const sides: LabelSide[] = [
    ...(current ? [current] : []),
    outY,
    inY,
    `${outY}-${outX}`,
    `${outY}-${inX}`,
    `${inY}-${outX}`,
    `${inY}-${inX}`,
    outX,
    inX,
  ];
  const side = sides.reduce((best, candidate) =>
    covered(positions[candidate]) < covered(positions[best]) ? candidate : best,
  );
  return { ...positions[side], side };
}
