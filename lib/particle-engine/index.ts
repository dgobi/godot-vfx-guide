import { Emitter } from "./emitter";
import { Renderer } from "./renderer";
import { createRng } from "./rng";
import type { Attractor, EngineOptions, Vec2 } from "./types";

/**
 * High-level canvas particle runner. Owns the rAF loop, IntersectionObserver
 * pause, reduced-motion handling, and fixed-step physics — consumers just
 * call start()/stop()/dispose() and pass in a DOM canvas.
 *
 * Requirements (brief §9):
 *   - Deterministic seeding (same seed → same visuals)
 *   - Fixed 60 Hz physics decoupled from display refresh
 *   - 2000 particle hard cap (enforced in Emitter)
 *   - Pause when off-screen
 *   - prefers-reduced-motion: render a single pre-processed snapshot instead of animating
 *   - toGDScript export hook on the Emitter config (call `toGDScript(engine.config)`)
 */
export class ParticleEngine {
  readonly canvas: HTMLCanvasElement;
  readonly emitter: Emitter;
  readonly renderer: Renderer;
  readonly options: EngineOptions;

  private running = false;
  private rafId: number | null = null;
  private lastTs = 0;
  private accumulator = 0;
  private readonly fixedDt = 1 / 60;
  private visible = true;
  private io: IntersectionObserver | null = null;
  private motionMql: MediaQueryList | null = null;
  private readonly onMotionChange: () => void;
  private reducedMotion = false;
  private ro: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, options: EngineOptions) {
    this.canvas = canvas;
    this.options = options;
    const rng = createRng(options.seed ?? 1);
    this.emitter = new Emitter(options.emitter, rng);
    this.renderer = new Renderer(canvas, {
      blendMode: options.blendMode,
      texture: options.emitter.texture,
    });

    this.resizeToElement();

    this.onMotionChange = () => {
      if (typeof window === "undefined") return;
      this.reducedMotion = this.motionMql?.matches ?? false;
      if (this.running) {
        // Re-render the snapshot when the preference flips.
        this.renderFrame();
      }
    };

    if (typeof window !== "undefined") {
      this.motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.reducedMotion = this.motionMql.matches;
      this.motionMql.addEventListener("change", this.onMotionChange);
    }
  }

  // --------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTs = 0;
    this.accumulator = 0;

    if (this.options.emitter.preprocess > 0) {
      this.emitter.preprocess(
        this.options.emitter.preprocess,
        this.getOrigin(),
        this.options.attractors,
      );
    }

    this.setupObservers();

    if (this.reducedMotion) {
      // Run a short preprocess so the snapshot has visible particles, then stop.
      if (this.options.emitter.preprocess === 0) {
        this.emitter.preprocess(0.4, this.getOrigin(), this.options.attractors);
      }
      this.renderFrame();
      return;
    }

    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId != null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  restart(): void {
    this.stop();
    this.emitter.reset();
    this.renderer.clear();
    this.start();
  }

  dispose(): void {
    this.stop();
    this.io?.disconnect();
    this.io = null;
    this.ro?.disconnect();
    this.ro = null;
    this.motionMql?.removeEventListener("change", this.onMotionChange);
    this.motionMql = null;
  }

  setOrigin(origin: Vec2): void {
    this.options.origin = origin;
  }

  setAttractors(attractors: Attractor[] | undefined): void {
    this.options.attractors = attractors;
  }

  getOrigin(): Vec2 {
    return this.options.origin ?? {
      x: this.renderer.width / 2,
      y: this.renderer.height / 2,
    };
  }

  // --------------------------------------------------------------------
  // Internals
  // --------------------------------------------------------------------

  private readonly tick = (ts: number): void => {
    if (!this.running) return;

    if (!this.visible) {
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }

    if (this.lastTs === 0) this.lastTs = ts;
    // Cap frame dt — if the tab was backgrounded we don't want to replay
    // 30 seconds of emission in one step.
    const frameDt = Math.min(0.1, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.accumulator += frameDt;

    const origin = this.getOrigin();
    while (this.accumulator >= this.fixedDt) {
      this.emitter.update(this.fixedDt, origin, this.options.attractors);
      this.accumulator -= this.fixedDt;
    }

    this.renderFrame();

    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderFrame(): void {
    this.renderer.clear();
    this.renderer.drawParticles(
      this.emitter.particles,
      this.emitter.material,
    );
  }

  private setupObservers(): void {
    if (typeof window === "undefined") return;

    if (!this.io && typeof IntersectionObserver !== "undefined") {
      this.io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            this.visible = entry.isIntersecting;
          }
        },
        { threshold: 0 },
      );
      this.io.observe(this.canvas);
    }

    if (!this.ro && typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => this.resizeToElement());
      this.ro.observe(this.canvas);
    }
  }

  private resizeToElement(): void {
    const rect = this.canvas.getBoundingClientRect();
    const width = rect.width || this.canvas.width;
    const height = rect.height || this.canvas.height;
    const dpr = typeof window !== "undefined"
      ? Math.min(2, window.devicePixelRatio || 1)
      : 1;
    this.renderer.resize(width, height, dpr);
  }
}

export { toGDScript } from "./export-gdscript";
export * from "./types";
