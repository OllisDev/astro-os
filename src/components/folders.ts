import type { IconName } from "./icons";

export interface FolderItem {
  name: string;
  paragraphs: string[];
  links?: { label: string; url: string }[];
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
        paragraphs: [
          "Bienvenido a ASTRO-OS, un homenaje no oficial sin relación con el artista.",
          "Proyecto de portfolio hecho con SDD (desarrollo guiado por especificación): primero se escriben la especificación y los contratos, y cada tarea se implementa, se prueba y se revisa por hitos.",
          "Arquitectura: catálogo validado con Zod, reproductor como máquina de estados y mapa en SVG, sobre React y TypeScript.",
        ],
        links: [{ label: "Código en GitHub", url: "https://github.com/OllisDev/astro-os" }],
      },
      {
        name: "BITACORA.LOG",
        paragraphs: ["Día 17: todas las balizas del sistema responden. Señal estable."],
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
