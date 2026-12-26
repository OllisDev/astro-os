import type { ReactNode } from "react";

export type IconName =
  | "orbit"
  | "folder"
  | "trash"
  | "alert"
  | "play"
  | "pause"
  | "stop"
  | "previous"
  | "next"
  | "embed";

const SHAPES: Record<IconName, ReactNode> = {
  orbit: (
    <>
      <circle cx="24" cy="24" r="7" data-fill />
      <ellipse cx="24" cy="24" rx="20" ry="8" transform="rotate(-28 24 24)" />
      <path d="M24 4v7M24 37v7" />
    </>
  ),
  folder: (
    <>
      <path d="M5 39V10h13l4 5h21v24z" data-fill />
      <path d="M5 21h38M11 33h10" />
    </>
  ),
  trash: (
    <>
      <path d="M11 15h26l-3 28H14z" data-fill />
      <path d="M7 15h34M19 15V8h10v7M20 22l1 14M28 22l-1 14" />
    </>
  ),
  alert: (
    <>
      <path d="M24 6 44 41H4z" data-fill />
      <path d="M24 18v12M24 34v3" />
    </>
  ),
  play: <path d="M12 6v36l28-18z" fill="currentColor" />,
  pause: <path d="M11 7h9v34h-9zM28 7h9v34h-9z" fill="currentColor" />,
  stop: <path d="M9 9h30v30H9z" fill="currentColor" />,
  previous: <path d="M40 8v32L16 24zM8 8h5v32H8z" fill="currentColor" />,
  next: <path d="M8 8v32l24-16zM35 8h5v32h-5z" fill="currentColor" />,
  embed: <path d="M5 8h38v32H5zM5 17h38M19 22v13l11-6.5z" />,
};

/** Icono decorativo: el texto accesible lo aporta siempre quien lo usa. */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      {SHAPES[name]}
    </svg>
  );
}

const GONDOLAS = Array.from({ length: 12 }, (_, i) => i * 30);

/** Emblema estático del parque: una noria cruzada por una órbita. */
export function ParkEmblem({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 400 400"
      preserveAspectRatio="xMaxYMax"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <circle cx="200" cy="200" r="140" />
      <circle cx="200" cy="200" r="126" />
      <circle cx="200" cy="200" r="60" />
      <circle cx="200" cy="200" r="16" fill="currentColor" />
      {GONDOLAS.map((angle) => (
        <g key={angle} transform={`rotate(${angle} 200 200)`}>
          <path d="M200 184V60" />
          <path d="M190 40h20v14h-20z" fill="currentColor" />
        </g>
      ))}
      <ellipse cx="200" cy="200" rx="195" ry="62" transform="rotate(-24 200 200)" />
    </svg>
  );
}
