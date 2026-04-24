import type { ReactNode } from "react";
import styles from "./Callout.module.css";

type Variant = "info" | "warn" | "tip";

const glyph: Record<Variant, string> = {
  info: "i",
  warn: "!",
  tip: "✦",
};

export function Callout({
  variant = "info",
  children,
}: {
  variant?: Variant;
  children: ReactNode;
}) {
  return (
    <aside className={`${styles.callout} ${styles[variant]}`} role="note">
      <span className={styles.icon} aria-hidden>
        {glyph[variant]}
      </span>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}
