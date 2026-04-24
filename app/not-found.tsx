import Link from "next/link";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <div className={styles.root}>
      <div className={styles.crumb}>Error / 404</div>

      <div className={styles.statusRow}>
        <span className={styles.status}>404</span>
        <span className={styles.statusBars} aria-hidden>
          <span />
          <span />
          <span />
        </span>
      </div>

      <h1 className={styles.title}>
        The particle system <em>is empty</em>.
      </h1>

      <p className={styles.lede}>
        No emitter at this path. No curves, no gradients, no sub-emitters ready
        to fire. The route you asked for isn&apos;t in this guide — at least not
        yet.
      </p>

      <div className={styles.suggestionBox}>
        <div className={styles.suggestionLabel}>Try one of these instead</div>
        <div className={styles.suggestionList}>
          <Link href="/" className={styles.suggestion}>
            <span className={styles.suggestionKind}>Home</span>
            <span className={styles.suggestionTitle}>The landing page</span>
          </Link>
          <Link
            href="/guide/introduction/what-is-vfx"
            className={styles.suggestion}
          >
            <span className={styles.suggestionKind}>Start</span>
            <span className={styles.suggestionTitle}>What is VFX?</span>
          </Link>
          <Link
            href="/guide/gpu-particles-2d/process-material"
            className={styles.suggestion}
          >
            <span className={styles.suggestionKind}>Flagship demo</span>
            <span className={styles.suggestionTitle}>ParticlePlayground</span>
          </Link>
          <Link href="/guide/tips/make-it-juicy" className={styles.suggestion}>
            <span className={styles.suggestionKind}>Victory lap</span>
            <span className={styles.suggestionTitle}>Make it feel juicy</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
