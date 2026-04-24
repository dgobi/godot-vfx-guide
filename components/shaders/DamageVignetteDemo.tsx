"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ShaderCanvas,
  hexToRgb,
} from "@/lib/shader-canvas/shader-canvas";
import { useFps } from "./fps-hook";
import styles from "./shader-demo.module.css";

/** A cheap "scene behind the vignette" — parallel gradient bands. */
function makeSceneCanvas(size = 256): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#1a2a4a");
  g.addColorStop(0.5, "#2f1b4a");
  g.addColorStop(1, "#1a2a4a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Decorative grid
  ctx.strokeStyle = "rgba(180, 200, 255, 0.1)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const x = (i / 8) * size;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, x);
    ctx.lineTo(size, x);
    ctx.stroke();
  }

  // Player-ish silhouette
  ctx.fillStyle = "#b9a8d6";
  ctx.beginPath();
  ctx.arc(size / 2, size * 0.42, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(size * 0.42, size * 0.5, size * 0.16, size * 0.28);

  return canvas;
}

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform float u_time;
  uniform float u_intensity;
  uniform float u_pulse_rate;
  uniform vec3 u_color;
  uniform float u_inner_radius;
  uniform float u_outer_radius;

  void main() {
    vec3 base = texture2D(u_tex, v_uv).rgb;

    vec2 centered = v_uv - vec2(0.5);
    float dist = length(centered) * 2.0;
    float vignette = smoothstep(u_inner_radius, u_outer_radius, dist);
    vignette = pow(vignette, 1.6);

    float pulse = 1.0;
    if (u_pulse_rate > 0.0) {
      pulse = 0.6 + 0.4 * (0.5 + 0.5 * sin(u_time * u_pulse_rate * 6.2831));
    }

    float alpha = vignette * u_intensity * pulse;
    vec3 mixed = mix(base, u_color, alpha);
    gl_FragColor = vec4(mixed, 1.0);
  }
`;

const COLOR_PRESETS = [
  { label: "Red", color: "#d12020" },
  { label: "Magenta", color: "#d030a0" },
  { label: "Gold", color: "#d0a030" },
  { label: "Cyan", color: "#20b0d0" },
];

export function DamageVignetteDemo() {
  const [intensityPeak, setIntensityPeak] = useState(0.85);
  const [pulseRate, setPulseRate] = useState(0);
  const [color, setColor] = useState("#d12020");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerRef = useRef<{ startTime: number; peak: number; sustained: number }>({
    startTime: 0,
    peak: 0,
    sustained: 0,
  });

  const stateRef = useRef({ intensityPeak, pulseRate, color });
  stateRef.current = { intensityPeak, pulseRate, color };

  const fps = useFps();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scene = makeSceneCanvas(256);
    const shader = new ShaderCanvas({
      canvas,
      fragment: FRAGMENT_SHADER,
      texture: scene,
      getUniforms: (time) => {
        const s = stateRef.current;
        const t = triggerRef.current;
        let intensity = t.sustained;
        if (t.startTime > 0) {
          const elapsed = time - t.startTime;
          if (elapsed < 0.1) {
            // Spike
            intensity = Math.max(intensity, (elapsed / 0.1) * t.peak);
          } else if (elapsed < 0.7) {
            // Decay
            intensity = Math.max(intensity, t.peak * (1 - (elapsed - 0.1) / 0.6));
          } else {
            t.startTime = 0;
          }
        }
        return {
          u_intensity: intensity,
          u_pulse_rate: s.pulseRate,
          u_color: hexToRgb(s.color),
          u_inner_radius: 0.3,
          u_outer_radius: 0.95,
        };
      },
    });
    shader.start();
    return () => shader.dispose();
  }, []);

  const takeDamage = useCallback(() => {
    triggerRef.current = {
      startTime: performance.now() / 1000,
      peak: intensityPeak,
      sustained: triggerRef.current.sustained,
    };
  }, [intensityPeak]);

  return (
    <div className={styles.root}>
      <div className={styles.stage}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={240}
          height={240}
        />
        <div className={styles.fpsReadout}>{fps} fps</div>
      </div>

      <div className={styles.controls}>
        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>intensity_peak</span>
            <span className={styles.value}>{intensityPeak.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1.2}
            step={0.05}
            value={intensityPeak}
            onChange={(e) => setIntensityPeak(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>pulse_rate (Hz)</span>
            <span className={styles.value}>{pulseRate.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={4}
            step={0.1}
            value={pulseRate}
            onChange={(e) => setPulseRate(parseFloat(e.target.value))}
          />
        </label>

        <div className={styles.colorRow}>
          <span className={styles.colorLabel}>vignette_color</span>
          <div className={styles.colorPills}>
            {COLOR_PRESETS.map((p) => (
              <button
                key={p.color}
                type="button"
                className={`${styles.colorPill} ${p.color === color ? styles.colorPillActive : ""}`}
                style={{ background: p.color }}
                onClick={() => setColor(p.color)}
                aria-label={p.label}
              />
            ))}
          </div>
        </div>

        <button type="button" className={styles.triggerBtn} onClick={takeDamage}>
          ▸ TAKE DAMAGE
        </button>
      </div>
    </div>
  );
}
