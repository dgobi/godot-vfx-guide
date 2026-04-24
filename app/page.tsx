import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.hero}>
      <div className={styles.crumb}>Godot VFX Field Guide</div>

      <h1 className={styles.title}>
        Make it <em>move</em>.
        <br />
        Make it <em className={styles.titleAlt}>sparkle</em>.
      </h1>

      <div className={styles.titleBars}>
        <span />
        <span />
        <span />
      </div>

      <p className={styles.lede}>
        An interactive reference for <em>tweens</em>, particles, shaders, and
        post-processing in Godot 4.6+. From &ldquo;it works&rdquo; to &ldquo;it
        feels good.&rdquo;
      </p>

      <div className={styles.scaffoldNote}>
        <span className={styles.pulse} />
        Phase 1 scaffold · pipeline and content arriving shortly
      </div>
    </div>
  );
}
