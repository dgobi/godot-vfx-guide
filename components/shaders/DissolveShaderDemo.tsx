"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ShaderCanvas,
  hexToRgb,
} from "@/lib/shader-canvas/shader-canvas";
import { makeTestSpriteCanvas } from "@/lib/shader-canvas/sprite";
import styles from "./DissolveShaderDemo.module.css";

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform float u_progress;
  uniform float u_noise_scale;
  uniform float u_edge_thickness;
  uniform vec3 u_edge_color;
  uniform float u_edge_brightness;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float f = 0.0;
    float amp = 0.55;
    for (int i = 0; i < 4; i++) {
      f += amp * valueNoise(p);
      p *= 2.05;
      amp *= 0.5;
    }
    return f;
  }

  void main() {
    vec4 col = texture2D(u_tex, v_uv);
    if (col.a < 0.02) discard;

    float noise = fbm(v_uv * u_noise_scale);
    float cutoff = u_progress;

    // Below cutoff — already dissolved
    if (noise < cutoff) {
      discard;
    }

    // In the edge band — render edge color
    if (noise < cutoff + u_edge_thickness) {
      vec3 edge = u_edge_color * u_edge_brightness;
      gl_FragColor = vec4(edge, col.a);
      return;
    }

    // Past the edge — original texture
    gl_FragColor = col;
  }
`;

const EDGE_COLOR_PRESETS = [
  { label: "Cyan", color: "#22d3ee" },
  { label: "Magenta", color: "#e879f9" },
  { label: "Flame", color: "#fb923c" },
  { label: "Lime", color: "#bef264" },
  { label: "White", color: "#ffffff" },
];

export function DissolveShaderDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shaderRef = useRef<ShaderCanvas | null>(null);

  const [progress, setProgress] = useState(0.42);
  const [noiseScale, setNoiseScale] = useState(8);
  const [edgeThickness, setEdgeThickness] = useState(0.06);
  const [edgeColor, setEdgeColor] = useState("#22d3ee");
  const [edgeBrightness, setEdgeBrightness] = useState(2.4);
  const [animating, setAnimating] = useState(false);

  // Keep current values in refs so the shader's uniform callback reads them
  // without rebuilding the ShaderCanvas on every slider move.
  const stateRef = useRef({
    progress,
    noiseScale,
    edgeThickness,
    edgeColor,
    edgeBrightness,
  });
  stateRef.current = {
    progress,
    noiseScale,
    edgeThickness,
    edgeColor,
    edgeBrightness,
  };

  const animRef = useRef<{ start: number | null; dir: 1 | -1 } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sprite = makeTestSpriteCanvas(256, "#8aa4cc");

    const shader = new ShaderCanvas({
      canvas,
      fragment: FRAGMENT_SHADER,
      texture: sprite,
      getUniforms: () => {
        const s = stateRef.current;
        return {
          u_progress: s.progress,
          u_noise_scale: s.noiseScale,
          u_edge_thickness: s.edgeThickness,
          u_edge_color: hexToRgb(s.edgeColor),
          u_edge_brightness: s.edgeBrightness,
        };
      },
    });
    shaderRef.current = shader;
    shader.start();

    return () => {
      shader.dispose();
      shaderRef.current = null;
    };
  }, []);

  // Auto-sweep: progress 0 → 1 → 0 in a loop while animating.
  useEffect(() => {
    if (!animating) {
      animRef.current = null;
      return;
    }
    animRef.current = { start: null, dir: 1 };
    let rafId = 0;
    const SPEED = 0.7; // full sweep in ~1.4s each direction
    const tick = (ts: number) => {
      const a = animRef.current;
      if (!a) return;
      if (a.start == null) a.start = ts;
      const dt = (ts - a.start) / 1000;
      a.start = ts;
      setProgress((prev) => {
        let next = prev + a.dir * SPEED * dt;
        if (next >= 1) {
          next = 1;
          a.dir = -1;
        } else if (next <= 0) {
          next = 0;
          a.dir = 1;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [animating]);

  const togglePlay = useCallback(() => setAnimating((a) => !a), []);

  return (
    <div className={styles.root}>
      <div className={styles.stage}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={300}
          height={300}
        />
      </div>

      <div className={styles.controls}>
        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>dissolve_progress</span>
            <span className={styles.value}>{progress.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={progress}
            onChange={(e) => setProgress(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>noise_scale</span>
            <span className={styles.value}>{noiseScale.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={1}
            max={24}
            step={0.5}
            value={noiseScale}
            onChange={(e) => setNoiseScale(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>edge_thickness</span>
            <span className={styles.value}>{edgeThickness.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.2}
            step={0.005}
            value={edgeThickness}
            onChange={(e) => setEdgeThickness(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>edge_brightness</span>
            <span className={styles.value}>{edgeBrightness.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={5}
            step={0.1}
            value={edgeBrightness}
            onChange={(e) => setEdgeBrightness(parseFloat(e.target.value))}
          />
        </label>

        <div className={styles.colorRow}>
          <span className={styles.colorLabel}>edge_color</span>
          <div className={styles.colorPills}>
            {EDGE_COLOR_PRESETS.map((p) => (
              <button
                key={p.color}
                type="button"
                className={`${styles.colorPill} ${p.color === edgeColor ? styles.colorPillActive : ""}`}
                style={{ background: p.color }}
                onClick={() => setEdgeColor(p.color)}
                aria-label={p.label}
                title={p.label}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          className={styles.playBtn}
          onClick={togglePlay}
          aria-label={animating ? "Pause" : "Auto-sweep"}
        >
          {animating ? "● PAUSE" : "▸ AUTO-SWEEP"}
        </button>
      </div>
    </div>
  );
}
