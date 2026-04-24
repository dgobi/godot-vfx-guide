import Link from "next/link";
import { AmbientParticles } from "@/components/landing/AmbientParticles";
import styles from "./page.module.css";

type Featured = {
  slug: string;
  group: string;
  title: string;
  description: string;
  accent: "cyan" | "magenta" | "lime";
};

const FEATURED: Featured[] = [
  {
    slug: "tweens/easing-gallery",
    group: "Tweens",
    title: "Easing gallery",
    description:
      "All twelve transitions crossed with all four ease directions, live. The first demo most readers bookmark.",
    accent: "cyan",
  },
  {
    slug: "gpu-particles-2d/process-material",
    group: "GPUParticles 2D",
    title: "ParticleProcessMaterial",
    description:
      "The flagship. A full inspector for every particle parameter Godot 4.6 exposes, with one-click GDScript export.",
    accent: "magenta",
  },
  {
    slug: "tips/make-it-juicy",
    group: "Tips & Tricks",
    title: "Make it feel juicy",
    description:
      "Three scenes, same mechanic. The difference between them is the subject of this entire guide.",
    accent: "lime",
  },
  {
    slug: "foundations/gpu-vs-cpu",
    group: "Foundations",
    title: "GPU vs CPU particles",
    description:
      "Start here. The editorial stance that shapes every other particle page in the guide.",
    accent: "cyan",
  },
  {
    slug: "recipes/explosion",
    group: "Recipes",
    title: "Explosion",
    description:
      "The first of twelve recipe pages — each with a live preview, full GDScript, and variations.",
    accent: "magenta",
  },
  {
    slug: "shaders/hit-flash",
    group: "Shader VFX",
    title: "Hit flash",
    description:
      "Four lines of shader code. The most-used VFX effect in any 2D game — live WebGL preview.",
    accent: "lime",
  },
];

export default function Home() {
  return (
    <div className={styles.root}>
      <div className={styles.hero}>
        <div className={styles.ambient} aria-hidden>
          <AmbientParticles className={styles.ambientCanvas} />
          <div className={styles.ambientFade} />
        </div>

        <div className={styles.heroInner}>
          <div className={styles.brandRow}>
            <div className={styles.brandMark} aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3 L14.5 10 L21 12 L14.5 14 L12 21 L9.5 14 L3 12 L9.5 10 Z" />
              </svg>
            </div>
            <div className={styles.brandMeta}>
              <span className={styles.brandLabel}>Godot VFX Field Guide</span>
              <span className={styles.brandVersion}>For Godot 4.6+ · GDScript</span>
            </div>
          </div>

          <h1 className={styles.title}>
            Make it <em>move</em>.
            <br />
            Make it <em className={styles.titleAlt}>sparkle</em>.
          </h1>

          <div className={styles.titleBars} aria-hidden>
            <span />
            <span />
            <span />
          </div>

          <p className={styles.lede}>
            An interactive reference for <em>tweens</em>, particles, shaders, and
            post-processing in Godot 4.6+. Every page goes from <em>concept</em>{" "}
            to <em>demo</em> to <em>annotated GDScript</em>, closing with a{" "}
            <em>mental model</em> you can carry into your own game.
          </p>

          <div className={styles.primaryRow}>
            <Link href="/guide/introduction/what-is-vfx" className={styles.primaryBtn}>
              Start the guide
              <span className={styles.primaryArrow} aria-hidden>
                →
              </span>
            </Link>
            <Link
              href="/guide/gpu-particles-2d/process-material"
              className={styles.secondaryBtn}
            >
              Jump to the playground
            </Link>
          </div>
        </div>
      </div>

      <section className={styles.featured}>
        <header className={styles.featuredHead}>
          <span className={styles.featuredTag}>// Featured pages</span>
          <h2 className={styles.featuredTitle}>
            Six places the guide <em>clicks</em>
          </h2>
        </header>

        <div className={styles.featuredGrid}>
          {FEATURED.map((item) => (
            <Link
              key={item.slug}
              href={`/guide/${item.slug}`}
              className={`${styles.card} ${styles[`card_${item.accent}`]}`}
            >
              <span className={styles.cardGroup}>{item.group}</span>
              <span className={styles.cardTitle}>{item.title}</span>
              <span className={styles.cardDesc}>{item.description}</span>
              <span className={styles.cardArrow} aria-hidden>
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.approach}>
        <header className={styles.approachHead}>
          <span className={styles.featuredTag}>// Editorial stance</span>
          <h2 className={styles.approachTitle}>
            What this guide <em>isn&apos;t</em>
          </h2>
        </header>

        <div className={styles.approachGrid}>
          <div className={styles.approachItem}>
            <strong className={styles.approachItemTitle}>Not a GLSL course.</strong>
            <p>
              Shaders here are <em>recipes</em>. Nine of them, each ~20 lines.
              For the language underneath, we point to{" "}
              <a
                href="https://thebookofshaders.com/"
                target="_blank"
                rel="noreferrer noopener"
              >
                The Book of Shaders
              </a>
              .
            </p>
          </div>
          <div className={styles.approachItem}>
            <strong className={styles.approachItemTitle}>
              Not a juice-philosophy essay.
            </strong>
            <p>
              You&apos;ll find <em>juice</em> throughout, but focused on the
              actual code and parameters. The tips section is where the
              philosophy lives, and it&apos;s short.
            </p>
          </div>
          <div className={styles.approachItem}>
            <strong className={styles.approachItemTitle}>Not Godot 3.x.</strong>
            <p>
              Godot 4.6+ only. `CPUParticles2D` is a deprecated fallback — see{" "}
              <Link href="/guide/foundations/gpu-vs-cpu">GPU vs CPU particles</Link>.
            </p>
          </div>
        </div>
      </section>

      <footer className={styles.foot}>
        <div className={styles.footBrand}>
          <div className={styles.footMark} aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 L14.5 10 L21 12 L14.5 14 L12 21 L9.5 14 L3 12 L9.5 10 Z" />
            </svg>
          </div>
          <div className={styles.footText}>
            <span className={styles.footName}>Godot VFX Field Guide</span>
            <span className={styles.footMeta}>
              Make it move. Make it sparkle. Designed for Godot 4.6+.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
