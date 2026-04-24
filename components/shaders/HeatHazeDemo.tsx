"use client";

import { useEffect, useRef, useState } from "react";
import { ShaderCanvas } from "@/lib/shader-canvas/shader-canvas";
import { useFps } from "./fps-hook";
import styles from "./shader-demo.module.css";

/**
 * Procedurally generates a "landscape" background — horizon gradient plus
 * a few horizontal bands — so the distortion has something to bite into.
 * The heat haze shader then samples it with UV-offset noise.
 */
function makeLandscapeCanvas(size = 256): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, "#1a2a4a");
  sky.addColorStop(0.55, "#b97054");
  sky.addColorStop(1, "#2a1a0e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, size, size);

  // Sun disc
  const sunX = size * 0.62;
  const sunY = size * 0.55;
  const sunR = size * 0.08;
  const sun = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR);
  sun.addColorStop(0, "#fff3b0");
  sun.addColorStop(0.5, "#ff8c4d");
  sun.addColorStop(1, "rgba(255, 140, 77, 0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2, 0, Math.PI * 2);
  ctx.fill();

  // Mountains silhouette
  ctx.fillStyle = "#1f1524";
  ctx.beginPath();
  ctx.moveTo(0, size * 0.7);
  ctx.lineTo(size * 0.15, size * 0.58);
  ctx.lineTo(size * 0.3, size * 0.64);
  ctx.lineTo(size * 0.5, size * 0.5);
  ctx.lineTo(size * 0.7, size * 0.62);
  ctx.lineTo(size * 0.85, size * 0.54);
  ctx.lineTo(size, size * 0.65);
  ctx.lineTo(size, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  // Ground bands
  const ground = ctx.createLinearGradient(0, size * 0.7, 0, size);
  ground.addColorStop(0, "#3a1d0c");
  ground.addColorStop(1, "#120806");
  ctx.fillStyle = ground;
  ctx.fillRect(0, size * 0.7, size, size * 0.3);

  return canvas;
}

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform float u_time;
  uniform float u_distortion;
  uniform float u_noise_scale;
  uniform float u_time_scale;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float value_noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    float t = u_time * u_time_scale;
    float nx = value_noise(v_uv * u_noise_scale + vec2(t, 0.0));
    float ny = value_noise(v_uv * u_noise_scale + vec2(0.0, t * -0.7) + vec2(17.0));
    vec2 offset = vec2(nx - 0.5, ny - 0.5) * u_distortion;

    // Haze strongest near the ground plane (v_uv.y low in WebGL UV = bottom)
    float ground_mask = smoothstep(0.3, 0.6, v_uv.y);
    offset *= ground_mask;

    vec3 color = texture2D(u_tex, v_uv + offset).rgb;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function HeatHazeDemo() {
  const [distortion, setDistortion] = useState(0.018);
  const [noiseScale, setNoiseScale] = useState(7);
  const [timeScale, setTimeScale] = useState(0.9);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ distortion, noiseScale, timeScale });
  stateRef.current = { distortion, noiseScale, timeScale };

  const fps = useFps();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const landscape = makeLandscapeCanvas(256);
    const shader = new ShaderCanvas({
      canvas,
      fragment: FRAGMENT_SHADER,
      texture: landscape,
      getUniforms: () => {
        const s = stateRef.current;
        return {
          u_distortion: s.distortion,
          u_noise_scale: s.noiseScale,
          u_time_scale: s.timeScale,
        };
      },
    });
    shader.start();
    return () => shader.dispose();
  }, []);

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
            <span>distortion_amount</span>
            <span className={styles.value}>{distortion.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.06}
            step={0.002}
            value={distortion}
            onChange={(e) => setDistortion(parseFloat(e.target.value))}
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
            max={20}
            step={0.5}
            value={noiseScale}
            onChange={(e) => setNoiseScale(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>time_scale</span>
            <span className={styles.value}>{timeScale.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={3}
            step={0.05}
            value={timeScale}
            onChange={(e) => setTimeScale(parseFloat(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
}
