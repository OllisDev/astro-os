import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Track } from "../data/tracks.schema";
import { REDUCED_MOTION, useMediaQuery } from "../useMediaQuery";
import { formatOrder } from "./format";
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
/** Espacio entre la órbita exterior y el borde: planeta, anillos y foco. */
const MARGIN = 60;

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
  const [pointed, setPointed] = useState<Track | null>(null);
  const planetsRef = useRef<(SVGGElement | null)[]>([]);
  const secondsRef = useRef(0);

  const selected = tracks.find((track) => track.id === selectedId);

  const scaleX = portrait ? TILT : 1;
  const scaleY = portrait ? 1 : TILT;
  const guides = tracks.filter((_, i) => i % GUIDE_STEP === 0);
  const maxRadius = Math.max(...tracks.map((track) => track.orbit.radius));
  const halfWidth = maxRadius * scaleX + MARGIN;
  const halfHeight = maxRadius * scaleY + MARGIN;

  // Las posiciones se escriben en el DOM: animar no vuelve a renderizar React.
  const placePlanets = useCallback(() => {
    tracks.forEach(({ orbit }, i) => {
      const angle = angleAt(orbit, secondsRef.current);
      const x = orbit.radius * scaleX * Math.cos(angle);
      const y = orbit.radius * scaleY * Math.sin(angle);
      planetsRef.current[i]?.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    });
  }, [tracks, scaleX, scaleY]);

  useLayoutEffect(placePlanets, [placePlanets]);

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
        <span>
          {selected
            ? `Pista activa: ${formatOrder(selected.order)} — ${selected.title}`
            : "Elige un planeta"}
        </span>
        <span className={styles.pointed}>
          {pointed && pointed !== selected && `${formatOrder(pointed.order)} ${pointed.title}`}
        </span>
      </p>
      <svg
        className={styles.map}
        viewBox={`${-halfWidth} ${-halfHeight} ${halfWidth * 2} ${halfHeight * 2}`}
        role="group"
        aria-label="Mapa orbital: usa las flechas para recorrer las pistas"
        data-orbiting={animated}
      >
        <g className={styles.orbits}>
          {guides.map(({ id, orbit }) => (
            <ellipse key={id} rx={orbit.radius * scaleX} ry={orbit.radius * scaleY} />
          ))}
          <circle className={styles.core} r="22" />
        </g>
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
            onFocus={() => setPointed(track)}
            onBlur={() => setPointed(null)}
            onMouseEnter={() => setPointed(track)}
            onMouseLeave={() => setPointed(null)}
          >
            <circle className={styles.halo} r={HALO_RADIUS} />
            <circle className={styles.body} r={PLANET_RADIUS} />
            {track.orbit.hasRings && (
              <path
                className={styles.ring}
                d={`M${-PLANET_RADIUS} -4C-52 12 52 12 ${PLANET_RADIUS} -4`}
                transform="translate(0 14)"
              />
            )}
            <text className={styles.order} y="1">
              {track.order}
            </text>
          </g>
        ))}
      </svg>
    </>
  );
}
