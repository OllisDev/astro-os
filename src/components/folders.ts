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
}

/** Carpetas con contenido ficticio. */
export const FOLDERS: FolderData[] = [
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
