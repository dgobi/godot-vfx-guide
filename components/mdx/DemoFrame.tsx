import type { ReactNode } from "react";
import styles from "./DemoFrame.module.css";

export function DemoFrame({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <figure className={styles.frame}>
      <header className={styles.head}>
        <div className={styles.label}>
          Demo: <strong>{label}</strong>
        </div>
        <div className={styles.live}>
          <span className={styles.pulse} aria-hidden />
          Interactive simulation
        </div>
      </header>
      <div className={styles.body}>{children}</div>
    </figure>
  );
}
