"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import styles from "./TrailsDemo.module.css";

type Mode = "line2d" | "particle" | "mesh";

type Sample = { x: number; y: number; t: number };

const CANVAS_W = 480;
const CANVAS_H = 260;
const TRAIL_MS = 550;
const LERP_FACTOR = 0.18;

const MODE_INFO: Record<Mode, { label: string; description: string }> = {
  line2d: {
    label: "Line2D",
    description: "Polyline connecting past positions. Cheap, pixel-precise, but always 1px or antialiased-pixel thin at the tail.",
  },
  particle: {
    label: "Particle",
    description: "GPUParticles2D with local_coords=false. Soft, glowing, additive — reads as 'light.' More expensive.",
  },
  mesh: {
    label: "Mesh strip",
    description: "Quad strip perpendicular to velocity. Smooth ribbon, textureable, taperable. The AAA choice for sword slashes and motion.",
  },
};

export function TrailsDemo() {
  const [mode, setMode] = useState<Mode>("mesh");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const targetRef = useRef({ x: CANVAS_W / 2, y: CANVAS_H / 2 });
  const posRef = useRef({ x: CANVAS_W / 2, y: CANVAS_H / 2 });
  const historyRef = useRef<Sample[]>([]);
  const modeRef = useRef<Mode>(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Auto-motion when the user isn't moving the mouse — ball swings in a
  // figure-8 so the demo looks alive without interaction.
  const autoRef = useRef({ lastInputAt: 0, t: 0 });

  const handlePointer = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    targetRef.current = {
      x: Math.max(12, Math.min(CANVAS_W - 12, x)),
      y: Math.max(12, Math.min(CANVAS_H - 12, y)),
    };
    autoRef.current.lastInputAt = performance.now();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    canvas.style.width = `${CANVAS_W}px`;
    canvas.style.height = `${CANVAS_H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const render = () => {
      const now = performance.now();

      // Auto-swing when no pointer input in the last 900 ms
      if (now - autoRef.current.lastInputAt > 900) {
        autoRef.current.t += 0.015;
        const cx = CANVAS_W / 2 + Math.sin(autoRef.current.t * 1.3) * 160;
        const cy = CANVAS_H / 2 + Math.sin(autoRef.current.t * 2.1) * 70;
        targetRef.current = { x: cx, y: cy };
      }

      // Smooth ball toward target
      posRef.current.x += (targetRef.current.x - posRef.current.x) * LERP_FACTOR;
      posRef.current.y += (targetRef.current.y - posRef.current.y) * LERP_FACTOR;

      // Record history
      historyRef.current.push({ x: posRef.current.x, y: posRef.current.y, t: now });
      // Trim
      while (
        historyRef.current.length > 0 &&
        now - historyRef.current[0].t > TRAIL_MS
      ) {
        historyRef.current.shift();
      }
      // Cap buffer
      if (historyRef.current.length > 200) {
        historyRef.current.splice(0, historyRef.current.length - 200);
      }

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const m = modeRef.current;
      if (m === "line2d") drawLine2D(ctx, historyRef.current, now);
      else if (m === "particle") drawParticle(ctx, historyRef.current, now);
      else drawMeshStrip(ctx, historyRef.current, now);

      drawBall(ctx, posRef.current.x, posRef.current.y);

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className={styles.root}>
      <div className={styles.pills}>
        {(Object.keys(MODE_INFO) as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            className={`${styles.pill} ${m === mode ? styles.pillActive : ""}`}
            onClick={() => setMode(m)}
          >
            {MODE_INFO[m].label}
          </button>
        ))}
      </div>

      <div
        ref={stageRef}
        className={styles.stage}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
      >
        <canvas ref={canvasRef} className={styles.canvas} />
        <div className={styles.hint}>move cursor here</div>
      </div>

      <p className={styles.desc}>{MODE_INFO[mode].description}</p>
    </div>
  );
}

// ============================================================
// Rendering per mode
// ============================================================

function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, 12);
  grad.addColorStop(0, "#e879f9");
  grad.addColorStop(1, "rgba(232, 121, 249, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fce7fe";
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawLine2D(
  ctx: CanvasRenderingContext2D,
  hist: Sample[],
  now: number,
): void {
  if (hist.length < 2) return;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 1; i < hist.length; i++) {
    const a = hist[i - 1];
    const b = hist[i];
    const age = (now - b.t) / TRAIL_MS;
    const alpha = Math.max(0, 1 - age);
    ctx.strokeStyle = `rgba(34, 211, 238, ${alpha * 0.9})`;
    ctx.lineWidth = 2 + (1 - age) * 1.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

function drawParticle(
  ctx: CanvasRenderingContext2D,
  hist: Sample[],
  now: number,
): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of hist) {
    const age = (now - p.t) / TRAIL_MS;
    const alpha = Math.max(0, 1 - age);
    const radius = 8 * (1 - age) + 2;
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    grad.addColorStop(0, `rgba(34, 211, 238, ${alpha * 0.7})`);
    grad.addColorStop(0.5, `rgba(232, 121, 249, ${alpha * 0.35})`);
    grad.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMeshStrip(
  ctx: CanvasRenderingContext2D,
  hist: Sample[],
  now: number,
): void {
  if (hist.length < 3) return;

  // Build perpendicular offset points on each side of the centerline, then
  // stroke + fill the resulting strip.
  const top: Array<{ x: number; y: number; alpha: number }> = [];
  const bot: Array<{ x: number; y: number; alpha: number }> = [];

  for (let i = 0; i < hist.length; i++) {
    const p = hist[i];
    const age = (now - p.t) / TRAIL_MS;
    const alpha = Math.max(0, 1 - age);
    const halfWidth = 7 * (1 - age * 0.9);

    let dx = 0;
    let dy = 0;
    if (i === 0) {
      dx = hist[1].x - p.x;
      dy = hist[1].y - p.y;
    } else if (i === hist.length - 1) {
      dx = p.x - hist[i - 1].x;
      dy = p.y - hist[i - 1].y;
    } else {
      dx = hist[i + 1].x - hist[i - 1].x;
      dy = hist[i + 1].y - hist[i - 1].y;
    }
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    top.push({
      x: p.x + nx * halfWidth,
      y: p.y + ny * halfWidth,
      alpha,
    });
    bot.push({
      x: p.x - nx * halfWidth,
      y: p.y - ny * halfWidth,
      alpha,
    });
  }

  // Fill the strip with a gradient along its length
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 1; i < hist.length; i++) {
    const a = top[i - 1];
    const b = top[i];
    const c = bot[i];
    const d = bot[i - 1];
    const avgAlpha = (a.alpha + b.alpha) * 0.5;

    // Fill quad
    ctx.fillStyle = `rgba(34, 211, 238, ${avgAlpha * 0.55})`;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
  }

  // Add a bright centerline stroke
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 1; i < hist.length; i++) {
    const a = hist[i - 1];
    const b = hist[i];
    const age = (now - b.t) / TRAIL_MS;
    const alpha = Math.max(0, 1 - age);
    ctx.strokeStyle = `rgba(232, 121, 249, ${alpha * 0.95})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}
