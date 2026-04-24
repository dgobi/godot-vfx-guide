import type { ReactNode } from "react";
import styles from "./Lede.module.css";

export function Lede({ children }: { children: ReactNode }) {
  return <p className={styles.lede}>{children}</p>;
}
