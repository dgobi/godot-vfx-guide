export type EmissionShape = "point" | "sphere" | "box" | "ring";

export type BlendMode = "normal" | "add" | "multiply" | "screen";

export type ColorStop = { offset: number; color: string };

export type Range = { min: number; max: number };

export type Vec2 = { x: number; y: number };

/**
 * Mirrors Godot 4.6 ParticleProcessMaterial at a concept level.
 * Not every property is implemented by the teaching-aid engine, but
 * the vocabulary should read 1:1 with Godot's inspector so the
 * "Copy as GDScript" output is legible to someone who's never
 * opened the browser demo.
 */
export interface ProcessMaterial {
  // ------- Emission -------
  emissionShape: EmissionShape;
  emissionSphereRadius?: number;
  emissionBoxExtents?: Vec2;
  emissionRingRadius?: { inner: number; outer: number };

  // ------- Direction & initial velocity -------
  direction: Vec2;
  spread: number; // degrees, total sweep around `direction`
  initialVelocity: Range;

  // ------- Per-particle dynamics -------
  gravity: Vec2;
  damping: Range;
  /** Godot 4.2+: when true, damping acts like friction rather than a linear decay. */
  dampingAsFriction: boolean;

  angularVelocity: Range; // degrees / second

  linearAccel: Range; // along particle velocity vector
  radialAccel: Range; // along (particle − emitter) vector
  tangentialAccel: Range; // perpendicular to radial, counter-clockwise positive

  // ------- Appearance over lifetime -------
  scale: Range;
  /** Samples 0..1 across particle life; multiplied into `scale`. */
  scaleCurve: number[];
  /** Color stops 0..1 across particle life. */
  colorRamp: ColorStop[];
  /** Alpha samples 0..1 across particle life; multiplies final color's alpha. */
  alphaCurve: number[];

  // ------- Lifetime controls -------
  lifetime: number; // seconds
  /** Godot 4.2+: 0..1 multiplier on effective amount. Useful for fade-in/out. */
  amountRatio: number;
  /** Godot 4.2+: 0..1 blend toward "dead" state. Applied as an extra late-life multiplier. */
  interpToEnd: number;
}

export interface EmitterConfig {
  amount: number;
  lifetime: number;
  oneShot: boolean;
  explosiveness: number; // 0..1 — 0 spreads spawns evenly, 1 bursts all at once
  preprocess: number; // seconds of simulation to run before first rendered frame
  material: ProcessMaterial;
  texture?: HTMLImageElement;
}

export interface EngineOptions {
  emitter: EmitterConfig;
  /** Deterministic seed — same seed produces the same sequence. */
  seed?: number;
  blendMode?: BlendMode;
  /** Emitter origin in CSS pixels relative to the canvas top-left. Defaults to canvas center. */
  origin?: Vec2;
  /**
   * Point attractors that pull particles toward (positive strength) or push
   * them away (negative strength). Approximates Godot's GPUParticlesAttractor2D
   * family without the SDF / vector-field options.
   */
  attractors?: Attractor[];
}

/**
 * Inverse-square(ish) attractor: force falls off with distance inside `radius`
 * and is zero outside. `strength` is roughly "pixels/sec² at unit distance."
 * Negative strength repels.
 */
export interface Attractor {
  position: Vec2;
  radius: number;
  strength: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 0..1 progress through the particle's own life. */
  age: number;
  life: number; // seconds remaining
  totalLife: number; // seconds assigned at spawn
  angle: number; // degrees (rendered rotation if texture is set)
  angularVel: number; // deg/sec

  // Per-particle samples cached at spawn so we don't re-roll each frame.
  baseScale: number;
  linearA: number;
  radialA: number;
  tangentA: number;
  damping: number;

  /** 0..1 random per particle — use for shader-like color noise, optional. */
  seed: number;
}

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}
