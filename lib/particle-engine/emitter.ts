import type {
  Attractor,
  EmitterConfig,
  Particle,
  ProcessMaterial,
  Vec2,
} from "./types";
import { rand } from "./rng";

/** Hard safety cap per brief §9 — teaching aid, not a game engine. */
export const MAX_PARTICLES = 2000;

const DEG2RAD = Math.PI / 180;

export class Emitter {
  readonly config: EmitterConfig;
  readonly material: ProcessMaterial;
  readonly particles: Particle[] = [];
  /** Ring-buffer index for slot reuse; prevents GC churn. */
  private cursor = 0;
  /** Fractional spawn debt carried between frames. */
  private spawnDebt = 0;
  private elapsed = 0;
  private finishedOneShot = false;

  constructor(
    config: EmitterConfig,
    private readonly rng: () => number,
  ) {
    this.config = config;
    this.material = config.material;
    const cap = Math.min(config.amount, MAX_PARTICLES);
    for (let i = 0; i < cap; i++) {
      this.particles.push(makeInactive());
    }
  }

  get capacity(): number {
    return this.particles.length;
  }

  /** Alive particle count — accurate, costs a linear scan. */
  aliveCount(): number {
    let n = 0;
    for (const p of this.particles) if (p.age < 1 && p.life > 0) n++;
    return n;
  }

  reset(): void {
    for (const p of this.particles) {
      p.age = 1;
      p.life = 0;
    }
    this.cursor = 0;
    this.spawnDebt = 0;
    this.elapsed = 0;
    this.finishedOneShot = false;
  }

  /** Fast-forward the simulation by `seconds`, without drawing. */
  preprocess(
    seconds: number,
    origin: Vec2,
    attractors: Attractor[] | undefined = undefined,
    stepDt = 1 / 60,
  ): void {
    const steps = Math.max(1, Math.round(seconds / stepDt));
    for (let i = 0; i < steps; i++) this.update(stepDt, origin, attractors);
  }

  update(dt: number, origin: Vec2, attractors?: Attractor[]): void {
    this.elapsed += dt;
    this.stepParticles(dt, origin, attractors);
    this.emit(dt, origin);
  }

  // --------------------------------------------------------------------
  // Particle stepping
  // --------------------------------------------------------------------

  private stepParticles(
    dt: number,
    origin: Vec2,
    attractors?: Attractor[],
  ): void {
    const m = this.material;
    for (const p of this.particles) {
      if (p.life <= 0) continue;

      // Age → [0,1] across totalLife.
      p.life -= dt;
      p.age = Math.max(0, Math.min(1, 1 - p.life / p.totalLife));

      // Linear accel along current velocity direction.
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > 1e-4 && p.linearA !== 0) {
        const nx = p.vx / speed;
        const ny = p.vy / speed;
        p.vx += nx * p.linearA * dt;
        p.vy += ny * p.linearA * dt;
      }

      // Radial accel: along vector (particle - origin).
      if (p.radialA !== 0) {
        const dx = p.x - origin.x;
        const dy = p.y - origin.y;
        const d = Math.hypot(dx, dy);
        if (d > 1e-4) {
          p.vx += (dx / d) * p.radialA * dt;
          p.vy += (dy / d) * p.radialA * dt;
        }
      }

      // Tangential accel: rotate radial vector 90° CCW.
      if (p.tangentA !== 0) {
        const dx = p.x - origin.x;
        const dy = p.y - origin.y;
        const d = Math.hypot(dx, dy);
        if (d > 1e-4) {
          p.vx += (-dy / d) * p.tangentA * dt;
          p.vy += (dx / d) * p.tangentA * dt;
        }
      }

      // Gravity.
      p.vx += m.gravity.x * dt;
      p.vy += m.gravity.y * dt;

      // Attractors: inverse-ish falloff inside `radius`, zero outside.
      if (attractors && attractors.length > 0) {
        for (const a of attractors) {
          const dx = a.position.x - p.x;
          const dy = a.position.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 1 || dist > a.radius) continue;
          const falloff = 1 - dist / a.radius;
          const force = a.strength * falloff * falloff;
          p.vx += (dx / dist) * force * dt;
          p.vy += (dy / dist) * force * dt;
        }
      }

      // Damping.
      if (p.damping !== 0) {
        if (m.dampingAsFriction) {
          const damp = Math.max(0, 1 - p.damping * dt);
          p.vx *= damp;
          p.vy *= damp;
        } else {
          const len = Math.hypot(p.vx, p.vy);
          const reduce = Math.min(len, p.damping * dt);
          if (len > 1e-4) {
            p.vx -= (p.vx / len) * reduce;
            p.vy -= (p.vy / len) * reduce;
          }
        }
      }

      // Integrate position.
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Angular integration (for textured particles).
      p.angle += p.angularVel * dt;
    }
  }

  // --------------------------------------------------------------------
  // Emission
  // --------------------------------------------------------------------

  private emit(dt: number, origin: Vec2): void {
    const cfg = this.config;
    const cap = this.capacity;
    if (cap === 0) return;

    if (cfg.oneShot) {
      if (this.finishedOneShot) return;
      // Burst: spawn `cap` particles across `lifetime * (1 - explosiveness)` seconds
      // at t=0. Explosiveness 1 = all at once; 0 = spread evenly across lifetime.
      const burstWindow = cfg.lifetime * (1 - cfg.explosiveness);
      if (burstWindow <= 0 || this.elapsed >= burstWindow) {
        const scaled = Math.round(cap * clamp01(this.material.amountRatio));
        for (let i = 0; i < scaled; i++) this.spawnOne(origin);
        this.finishedOneShot = true;
      } else {
        const target = Math.round(
          (this.elapsed / burstWindow) * cap * clamp01(this.material.amountRatio),
        );
        const alive = this.aliveCount();
        for (let i = 0; i < target - alive; i++) this.spawnOne(origin);
      }
      return;
    }

    // Continuous emission: spawn rate = amount / lifetime, scaled by amountRatio.
    const rate = (cap / cfg.lifetime) * clamp01(this.material.amountRatio);
    this.spawnDebt += rate * dt;
    while (this.spawnDebt >= 1) {
      this.spawnOne(origin);
      this.spawnDebt -= 1;
    }
  }

  private spawnOne(origin: Vec2): void {
    const p = this.nextFreeParticle();
    if (!p) return;

    const m = this.material;

    // Position: inside emission shape, centered on origin.
    const pos = sampleEmission(m, origin, this.rng);
    p.x = pos.x;
    p.y = pos.y;

    // Direction: base vector + spread in degrees.
    const baseAngle = Math.atan2(m.direction.y, m.direction.x);
    const spreadRad = m.spread * DEG2RAD;
    const angle = baseAngle + (this.rng() - 0.5) * spreadRad;
    const speed = rand(this.rng, m.initialVelocity.min, m.initialVelocity.max);
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;

    // Per-particle dynamics draws.
    p.linearA = rand(this.rng, m.linearAccel.min, m.linearAccel.max);
    p.radialA = rand(this.rng, m.radialAccel.min, m.radialAccel.max);
    p.tangentA = rand(this.rng, m.tangentialAccel.min, m.tangentialAccel.max);
    p.damping = rand(this.rng, m.damping.min, m.damping.max);
    p.angularVel = rand(this.rng, m.angularVelocity.min, m.angularVelocity.max);
    p.baseScale = rand(this.rng, m.scale.min, m.scale.max);

    p.angle = 0;
    p.totalLife = this.config.lifetime;
    p.life = p.totalLife;
    p.age = 0;
    p.seed = this.rng();
  }

  private nextFreeParticle(): Particle | null {
    const cap = this.capacity;
    for (let i = 0; i < cap; i++) {
      const idx = (this.cursor + i) % cap;
      const p = this.particles[idx];
      if (p.life <= 0) {
        this.cursor = (idx + 1) % cap;
        return p;
      }
    }
    return null;
  }
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function makeInactive(): Particle {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 1,
    life: 0,
    totalLife: 0,
    angle: 0,
    angularVel: 0,
    baseScale: 1,
    linearA: 0,
    radialA: 0,
    tangentA: 0,
    damping: 0,
    seed: 0,
  };
}

// --------------------------------------------------------------------
// Emission shape sampling
// --------------------------------------------------------------------

function sampleEmission(
  m: ProcessMaterial,
  origin: Vec2,
  rng: () => number,
): Vec2 {
  switch (m.emissionShape) {
    case "point":
      return { x: origin.x, y: origin.y };

    case "sphere": {
      const r = m.emissionSphereRadius ?? 0;
      // Uniform within a disc. sqrt(rng) avoids the center-bias of naive r=rng*R.
      const theta = rng() * Math.PI * 2;
      const radius = Math.sqrt(rng()) * r;
      return {
        x: origin.x + Math.cos(theta) * radius,
        y: origin.y + Math.sin(theta) * radius,
      };
    }

    case "box": {
      const ex = m.emissionBoxExtents ?? { x: 0, y: 0 };
      return {
        x: origin.x + (rng() * 2 - 1) * ex.x,
        y: origin.y + (rng() * 2 - 1) * ex.y,
      };
    }

    case "ring": {
      const { inner = 0, outer = 0 } = m.emissionRingRadius ?? { inner: 0, outer: 0 };
      const theta = rng() * Math.PI * 2;
      // Uniform within an annulus: inverse-transform on r².
      const r = Math.sqrt(inner * inner + rng() * (outer * outer - inner * inner));
      return {
        x: origin.x + Math.cos(theta) * r,
        y: origin.y + Math.sin(theta) * r,
      };
    }
  }
}
