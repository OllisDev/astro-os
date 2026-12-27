import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { Track } from "../data/tracks.schema";
import { REDUCED_MOTION, useMediaQuery } from "../useMediaQuery";
import { formatOrder } from "./format";
import { placeLabel, type LabelSide } from "./labelPlacement";
import styles from "./OrbitalMap.module.css";

/** Las órbitas se achatan sobre un eje para verse en perspectiva. */
const TILT = 0.7;
const PLANET_RADIUS = 26;
/**
 * Zona pulsable y halo que separa el planeta de las líneas. Dos planetas
 * nunca se acercan a menos de 78 unidades, así que no se tapan entre sí.
 */
const HALO_RADIUS = 36;
/** Se dibuja una órbita de cada cuatro: las 17 juntas producen moiré. */
const GUIDE_STEP = 4;
/** Espacio entre la órbita exterior y el borde: planeta, perímetro y foco. */
const MARGIN = 60;
/** Distancia de la órbita exterior al perímetro graduado. */
const PERIMETER = 48;
/** Del centro del planeta al borde de su etiqueta: deja libre el contorno de foco. */
const LABEL_GAP = 52;

const NEXT_KEYS = ["ArrowRight", "ArrowDown"];
const PREVIOUS_KEYS = ["ArrowLeft", "ArrowUp"];

/**
 * Giro común de 1°/s más una deriva propia según `speed`. Si cada planeta
 * girase a su velocidad acabarían tapándose y no se podrían pulsar.
 */
function angleAt({ angleOffsetDeg, speed }: Track["orbit"], seconds: number): number {
  const degrees = angleOffsetDeg + seconds + 5 * Math.sin(seconds * speed * 0.1);
  return (degrees * Math.PI) / 180;
}

/** Marcas cada 10° en el perímetro, más largas cada 30°. */
function tickMarks(radiusX: number, radiusY: number): string {
  return Array.from({ length: 36 }, (_, i) => {
    const angle = (i * Math.PI) / 18;
    const point = (offset: number) =>
      `${((radiusX + offset) * Math.cos(angle)).toFixed(1)} ${((radiusY + offset) * Math.sin(angle)).toFixed(1)}`;
    return `M${point(i % 3 === 0 ? -10 : 0)}L${point(8)}`;
  }).join("");
}

/** Adorno del planeta, siempre dentro del halo: anillo, satélite o arco. */
function ornamentOf({ order, orbit }: Track): "ring" | "moon" | "arc" {
  if (orbit.hasRings) return "ring";
  return order % 2 === 0 ? "moon" : "arc";
}

const labelOf = (track: Track) => `${formatOrder(track.order)} ${track.title}`;

interface OrbitalMapProps {
  tracks: Track[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  cleanMode: boolean;
}

export function OrbitalMap({ tracks, selectedId, onSelect, cleanMode }: OrbitalMapProps) {
  const reducedMotion = useMediaQuery(REDUCED_MOTION);
  const portrait = useMediaQuery("(max-width: 40rem)");
  const animated = !cleanMode && !reducedMotion;
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const planetsRef = useRef<(SVGGElement | null)[]>([]);
  const labelsRef = useRef(new Map<string, SVGGElement>());
  const routeRef = useRef<SVGPolylineElement>(null);
  const activeRouteRef = useRef<SVGPolylineElement>(null);
  const secondsRef = useRef(0);
  const shadeId = useId();

  const selectedIndex = tracks.findIndex((track) => track.id === selectedId);
  const selected = tracks[selectedIndex];
  // La última queda encima: la que señala el usuario tapa a la activa.
  const labelled = [...new Set([selectedId, focusedId, hoveredId])].flatMap(
    (id) => tracks.find((track) => track.id === id) ?? [],
  );

  const scaleX = portrait ? TILT : 1;
  const scaleY = portrait ? 1 : TILT;
  const guides = tracks.filter((_, i) => i % GUIDE_STEP === 0);
  const maxRadius = Math.max(...tracks.map((track) => track.orbit.radius));
  const halfWidth = maxRadius * scaleX + MARGIN;
  const halfHeight = maxRadius * scaleY + MARGIN;
  const perimeterX = maxRadius * scaleX + PERIMETER;
  const perimeterY = maxRadius * scaleY + PERIMETER;
  // En vertical el mapa se ve más pequeño: la etiqueta crece para compensarlo.
  const labelSize = portrait ? 34 : 26;
  const labelHeight = labelSize * 1.5;

  // Las posiciones se escriben en el DOM: animar no vuelve a renderizar React.
  const placePlanets = useCallback(() => {
    const planets = tracks.map(({ orbit }, i) => {
      const angle = angleAt(orbit, secondsRef.current);
      const x = orbit.radius * scaleX * Math.cos(angle);
      const y = orbit.radius * scaleY * Math.sin(angle);
      planetsRef.current[i]?.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);

      return { x, y };
    });

    for (const [id, label] of labelsRef.current) {
      const index = tracks.findIndex((track) => track.id === id);
      const position = placeLabel({
        planet: planets[index]!,
        others: planets.filter((_, i) => i !== index),
        planetRadius: PLANET_RADIUS,
        width: Number(label.dataset.width),
        height: labelHeight,
        gap: LABEL_GAP,
        bounds: { x: halfWidth - 2, y: halfHeight - 2 },
        current: label.dataset.side as LabelSide | undefined,
      });
      label.dataset.side = position.side;
      label.setAttribute(
        "transform",
        `translate(${position.x.toFixed(2)} ${position.y.toFixed(2)})`,
      );
    }

    const points = planets.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`);
    routeRef.current?.setAttribute("points", points.join(" "));
    // Tramos que unen la pista activa con la anterior y la siguiente.
    const active =
      selectedIndex === -1 ? [] : points.slice(Math.max(0, selectedIndex - 1), selectedIndex + 2);
    activeRouteRef.current?.setAttribute("points", active.join(" "));
  }, [tracks, scaleX, scaleY, halfWidth, halfHeight, labelHeight, selectedIndex]);

  // También al aparecer una etiqueta: con el mapa quieto nadie más la coloca.
  useLayoutEffect(placePlanets, [placePlanets, hoveredId, focusedId]);

  // Único bucle del mapa. Al pararse, los planetas se quedan donde estaban.
  useEffect(() => {
    if (!animated) return;
    let previous: number | null = null;
    let frame = requestAnimationFrame(function tick(now) {
      // El tope evita saltos al volver a una pestaña que estaba en segundo plano.
      if (previous !== null) secondsRef.current += Math.min(now - previous, 100) / 1000;
      previous = now;
      placePlanets();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [animated, placePlanets]);

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = tracks.length - 1;
    let target: number;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(tracks[index]!.id);
      return;
    } else if (NEXT_KEYS.includes(event.key)) target = index === last ? 0 : index + 1;
    else if (PREVIOUS_KEYS.includes(event.key)) target = index === 0 ? last : index - 1;
    else return;
    event.preventDefault();
    planetsRef.current[target]?.focus();
  };

  return (
    <>
      {/* Refuerzo visual: cada planeta ya lleva su nombre accesible. */}
      <p className={styles.caption} aria-hidden="true">
        {selected
          ? `Pista activa: ${formatOrder(selected.order)} — ${selected.title}`
          : "Elige un planeta"}
      </p>
      <svg
        className={styles.map}
        viewBox={`${-halfWidth} ${-halfHeight} ${halfWidth * 2} ${halfHeight * 2}`}
        role="group"
        aria-label="Mapa orbital: usa las flechas para recorrer las pistas"
        data-orbiting={animated}
      >
        <defs>
          <radialGradient id={shadeId} cx="0.32" cy="0.28" r="0.8">
            <stop className={styles.lit} offset="0" />
            <stop className={styles.shadow} offset="1" />
          </radialGradient>
        </defs>
        <g className={styles.chart}>
          <path d={`M${-perimeterX} 0H${perimeterX}M0 ${-perimeterY}V${perimeterY}`} />
          <ellipse rx={perimeterX} ry={perimeterY} />
          <path className={styles.ticks} d={tickMarks(perimeterX, perimeterY)} />
        </g>
        <g className={styles.orbits}>
          {guides.map(({ id, orbit }) => (
            <ellipse key={id} rx={orbit.radius * scaleX} ry={orbit.radius * scaleY} />
          ))}
          <circle className={styles.coreRing} r="24" />
          <circle className={styles.core} r="14" />
        </g>
        <polyline ref={routeRef} className={styles.route} />
        <polyline ref={activeRouteRef} className={styles.activeRoute} />
        {tracks.map((track, i) => (
          <g
            key={track.id}
            ref={(element) => {
              planetsRef.current[i] = element;
            }}
            className={styles.planet}
            role="button"
            tabIndex={0}
            aria-label={`${track.order}. ${track.title}`}
            aria-pressed={track.id === selectedId}
            onClick={() => onSelect(track.id)}
            onKeyDown={(event) => onKeyDown(event, i)}
            onFocus={() => setFocusedId(track.id)}
            onBlur={() => setFocusedId(null)}
            onMouseEnter={() => setHoveredId(track.id)}
            onMouseLeave={() => setHoveredId(null)}
          >
            <circle className={styles.halo} r={HALO_RADIUS} />
            <Ornament track={track} />
            <circle className={styles.body} r={PLANET_RADIUS} fill={`url(#${shadeId})`} />
            {track.orbit.hasRings && (
              <path className={styles.ring} d="M-34 0A34 15 0 0 0 34 0" transform={ringTilt(track)} />
            )}
            <text className={styles.order} y="1">
              {track.order}
            </text>
          </g>
        ))}
        {/* Capa superior: ningún planeta tapa las etiquetas ni ellas el ratón. */}
        <g className={styles.labels} aria-hidden="true">
          {labelled.map((track) => {
            const text = labelOf(track);
            // Cifras y letras monoespaciadas: 0,6 em cada una, más el margen.
            const width = (text.length * 0.6 + 0.8) * labelSize;
            return (
              <g
                key={track.id}
                ref={(element) => {
                  if (element) labelsRef.current.set(track.id, element);
                  else labelsRef.current.delete(track.id);
                }}
                data-width={width}
                data-active={track.id === selectedId}
              >
                <rect x={-width / 2} y={-labelHeight / 2} width={width} height={labelHeight} />
                <text y="1" fontSize={labelSize}>
                  {text}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </>
  );
}

/** Inclinación propia de cada anillo, entre -30° y 30°. */
const ringTilt = ({ orbit }: Track) => `rotate(${(orbit.angleOffsetDeg % 60) - 30})`;

/** Parte del adorno que queda detrás del planeta, con un ángulo distinto en cada uno. */
function Ornament({ track }: { track: Track }) {
  const kind = ornamentOf(track);
  if (kind === "ring") {
    return <path className={styles.ring} d="M-34 0A34 15 0 0 1 34 0" transform={ringTilt(track)} />;
  }
  return (
    <g className={styles.ornament} transform={`rotate(${track.orbit.angleOffsetDeg})`}>
      <circle className={styles[kind]} r="32" pathLength="360" />
      {kind === "moon" && <circle className={styles.satellite} cx="31" r="4.5" />}
    </g>
  );
}
