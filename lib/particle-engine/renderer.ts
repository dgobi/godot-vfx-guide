import {
  rgbaString,
  sampleCurve,
  sampleRamp,
} from "./process-material";
import type {
  BlendMode,
  Particle,
  ProcessMaterial,
} from "./types";

const BLEND_MAP: Record<BlendMode, GlobalCompositeOperation> = {
  normal: "source-over",
  add: "lighter",
  multiply: "multiply",
  screen: "screen",
};

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  blendMode: BlendMode;
  texture?: HTMLImageElement;

  constructor(
    readonly canvas: HTMLCanvasElement,
    options: { blendMode?: BlendMode; texture?: HTMLImageElement },
  ) {
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
    this.blendMode = options.blendMode ?? "normal";
    this.texture = options.texture;
    this.dpr = 1;
    this.width = canvas.width;
    this.height = canvas.height;
  }

  /** Call whenever the canvas element's CSS size or devicePixelRatio changes. */
  resize(cssWidth: number, cssHeight: number, dpr = 1): void {
    this.width = cssWidth;
    this.height = cssHeight;
    this.dpr = dpr;
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  clear(): void {
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }

  drawParticles(particles: Particle[], material: ProcessMaterial): void {
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = BLEND_MAP[this.blendMode];

    for (const p of particles) {
      if (p.life <= 0 || p.age >= 1) continue;

      // Interp-to-end nudges t forward in the final stretch of life so the
      // particle "commits" to its end state (mirrors Godot 4.2's behavior).
      const interpT = blendToEnd(p.age, material.interpToEnd);
      const scaleMult = sampleCurve(material.scaleCurve, interpT);
      const alphaMult = sampleCurve(material.alphaCurve, interpT);
      const color = sampleRamp(material.colorRamp, interpT);
      color.a *= alphaMult;

      if (color.a <= 0.01) continue;

      const radius = Math.max(0.5, p.baseScale * scaleMult);

      if (this.texture) {
        this.drawTextured(p, radius, color.a, color);
      } else {
        this.drawSoftDot(p, radius, color);
      }
    }

    ctx.restore();
  }

  /** Soft dot with radial-gradient falloff — the default "Godot particle" look. */
  private drawSoftDot(
    p: Particle,
    radius: number,
    rgba: { r: number; g: number; b: number; a: number },
  ): void {
    const { ctx } = this;
    const rgbaStr = rgbaString(rgba);
    const transparent = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, 0)`;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    g.addColorStop(0, rgbaStr);
    g.addColorStop(0.4, rgbaString({ ...rgba, a: rgba.a * 0.8 }));
    g.addColorStop(1, transparent);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawTextured(
    p: Particle,
    radius: number,
    alpha: number,
    tint: { r: number; g: number; b: number },
  ): void {
    const { ctx, texture } = this;
    if (!texture) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.angle * Math.PI) / 180);
    ctx.globalAlpha = alpha;
    const size = radius * 2;
    ctx.drawImage(texture, -radius, -radius, size, size);
    // Multiply tint as an overlay — cheap approximation of Godot's color modulation.
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = `rgb(${tint.r}, ${tint.g}, ${tint.b})`;
    ctx.fillRect(-radius, -radius, size, size);
    ctx.restore();
  }
}

function blendToEnd(t: number, interpToEnd: number): number {
  if (interpToEnd <= 0) return t;
  const amt = interpToEnd > 1 ? 1 : interpToEnd;
  return t + (1 - t) * amt * t; // quadratic push toward 1 in late life
}
