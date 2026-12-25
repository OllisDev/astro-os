import type { IconName } from "./icons";

export interface FolderItem {
  name: string;
  content: string;
}

export interface FolderData {
  id: string;
  name: string;
  icon: IconName;
  items: FolderItem[];
  emptyMessage: string;
  /** Acceso visible y enfocable que todavía no se puede abrir. */
  disabled?: boolean;
}

/** Contenido ficticio del escritorio. */
export const FOLDERS: FolderData[] = [
  {
    id: "orbital-map",
    name: "Mapa Orbital 2D",
    icon: "orbit",
    items: [],
    emptyMessage: "Mapa orbital no disponible todavía.",
    disabled: true,
  },
  {
    id: "documents",
    name: "Documentos",
    icon: "folder",
    items: [
      {
        name: "LEEME.TXT",
        content: "Bienvenido a ASTRO-OS, un homenaje no oficial sin relación con el artista.",
      },
      {
        name: "BITACORA.LOG",
        content: "Día 17: todas las balizas del sistema responden. Señal estable.",
      },
    ],
    emptyMessage: "Esta carpeta está vacía.",
  },
  {
    id: "trash",
    name: "Papelera",
    icon: "trash",
    items: [],
    emptyMessage: "La papelera está vacía.",
  },
];
