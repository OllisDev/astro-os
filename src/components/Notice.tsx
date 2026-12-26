import { Icon } from "./icons";
import styles from "./Notice.module.css";

/** Aviso en ámbar. La región existe siempre para que se anuncie al aparecer. */
export function Notice({ message }: { message: string | null }) {
  return (
    <div role="status">
      {message && (
        <p className={styles.notice}>
          <Icon name="alert" className={styles.icon} />
          {message}
        </p>
      )}
    </div>
  );
}
