import type { ReactNode } from "react";
import styles from "./KeyPoints.module.css";

export function KeyPoints({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}

type Accent = "cyan" | "magenta" | "lime";

export function KeyPoint({
  title,
  accent = "cyan",
  children,
}: {
  title: string;
  accent?: Accent;
  children: ReactNode;
}) {
  return (
    <div className={`${styles.card} ${styles[accent]}`}>
      <h4 className={styles.title}>{title}</h4>
      <p className={styles.body}>{children}</p>
    </div>
  );
}
