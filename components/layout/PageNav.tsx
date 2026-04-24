import Link from "next/link";
import type { NavItem } from "@/content/_navigation";
import styles from "./PageNav.module.css";

export function PageNav({
  prev,
  next,
}: {
  prev: NavItem | null;
  next: NavItem | null;
}) {
  return (
    <nav className={styles.nav} aria-label="Guide page navigation">
      {prev ? (
        <Link href={`/guide/${prev.slug}`} className={styles.prev}>
          <span className={styles.arrow} aria-hidden>
            ←
          </span>
          <span>
            <span className={styles.dir}>Previous</span>
            <span className={styles.title}>{prev.title}</span>
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={`/guide/${next.slug}`} className={styles.next}>
          <span>
            <span className={styles.dir}>Next</span>
            <span className={styles.title}>{next.title}</span>
          </span>
          <span className={styles.arrow} aria-hidden>
            →
          </span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
