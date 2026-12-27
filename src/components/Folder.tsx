import type { FolderData } from "./folders";
import { Window } from "./Window";
import styles from "./Folder.module.css";

interface FolderProps {
  folder: FolderData;
  onClose: () => void;
}

export function Folder({ folder, onClose }: FolderProps) {
  return (
    <Window title={folder.name} onClose={onClose}>
      {folder.items.length === 0 ? (
        <p className={styles.empty}>{folder.emptyMessage}</p>
      ) : (
        <ul className={styles.items}>
          {folder.items.map((item) => (
            <li key={item.name}>
              <details>
                <summary>{item.name}</summary>
                <div className={styles.content}>
                  {item.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {item.links?.map(({ label, url }) => (
                    <p key={url}>
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {label}
                      </a>
                    </p>
                  ))}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Window>
  );
}
