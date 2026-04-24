import type { ReactNode } from "react";
import styles from "./RecipeCard.module.css";

export function RecipeCard({
  label,
  parameters,
  children,
}: {
  label: string;
  parameters?: Array<{ key: string; value: string }>;
  children: ReactNode;
}) {
  return (
    <figure className={styles.card}>
      <header className={styles.head}>
        <div className={styles.label}>
          Recipe: <strong>{label}</strong>
        </div>
        <div className={styles.live}>
          <span className={styles.pulse} aria-hidden />
          Looping preview
        </div>
      </header>
      <div className={styles.body}>{children}</div>
      {parameters && parameters.length > 0 ? (
        <div className={styles.paramRow}>
          {parameters.map((p) => (
            <div key={p.key} className={styles.param}>
              <span className={styles.paramKey}>{p.key}</span>
              <span className={styles.paramValue}>{p.value}</span>
            </div>
          ))}
        </div>
      ) : null}
    </figure>
  );
}
