"use client";

import { useEffect, useRef, useState } from "react";
import {
  ShaderCanvas,
  hexToRgb,
} from "@/lib/shader-canvas/shader-canvas";
import { makeTestSpriteCanvas } from "@/lib/shader-canvas/sprite";
import { useFps } from "./fps-hook";
import styles from "./shader-demo.module.css";

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform float u_time;
  uniform float u_scanline_density;
  uniform float u_scanline_intensity;
  uniform float u_scroll_speed;
  uniform float u_rgb_split;
  uniform float u_flicker;
  uniform vec3 u_tint;

  float hash(float x) {
    return fract(sin(x * 12.9898) * 43758.5453);
  }

  void main() {
    float r = texture2D(u_tex, v_uv + vec2(u_rgb_split, 0.0)).r;
    float g = texture2D(u_tex, v_uv).g;
    float b = texture2D(u_tex, v_uv - vec2(u_rgb_split, 0.0)).b;
    float a = texture2D(u_tex, v_uv).a;
    vec3 rgb = vec3(r, g, b);

    float scan_y = v_uv.y * u_scanline_density + u_time * u_scroll_speed * u_scanline_density;
    float scan = 1.0 - u_scanline_intensity * (0.5 + 0.5 * sin(scan_y * 6.2831));

    float flicker = 1.0 - u_flicker * hash(floor(u_time * 60.0));

    rgb = rgb * u_tint * scan * flicker;
    gl_FragColor = vec4(rgb, a * 0.85);
  }
`;

const TINT_PRESETS = [
  { label: "Cyan", color: "#7bdfff" },
  { label: "Magenta", color: "#ff8dff" },
  { label: "Green", color: "#a6ff94" },
];

export function HologramDemo() {
  const [scanlineDensity, setScanlineDensity] = useState(90);
  const [scrollSpeed, setScrollSpeed] = useState(0.35);
  const [rgbSplit, setRgbSplit] = useState(0.004);
  const [flicker, setFlicker] = useState(0.08);
  const [tint, setTint] = useState("#7bdfff");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ scanlineDensity, scrollSpeed, rgbSplit, flicker, tint });
  stateRef.current = { scanlineDensity, scrollSpeed, rgbSplit, flicker, tint };

  const fps = useFps();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sprite = makeTestSpriteCanvas(256, "#eaecf5");
    const shader = new ShaderCanvas({
      canvas,
      fragment: FRAGMENT_SHADER,
      texture: sprite,
      getUniforms: () => {
        const s = stateRef.current;
        return {
          u_scanline_density: s.scanlineDensity,
          u_scanline_intensity: 0.3,
          u_scroll_speed: s.scrollSpeed,
          u_rgb_split: s.rgbSplit,
          u_flicker: s.flicker,
          u_tint: hexToRgb(s.tint),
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
          className={`${styles.canvas} ${styles.canvasAlt}`}
          width={240}
          height={240}
        />
        <div className={styles.fpsReadout}>{fps} fps</div>
      </div>

      <div className={styles.controls}>
        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>scanline_density</span>
            <span className={styles.value}>{scanlineDensity.toFixed(0)}</span>
          </div>
          <input
            type="range"
            min={20}
            max={200}
            step={5}
            value={scanlineDensity}
            onChange={(e) => setScanlineDensity(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>scroll_speed</span>
            <span className={styles.value}>{scrollSpeed.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.05}
            value={scrollSpeed}
            onChange={(e) => setScrollSpeed(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>rgb_split</span>
            <span className={styles.value}>{rgbSplit.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.02}
            step={0.001}
            value={rgbSplit}
            onChange={(e) => setRgbSplit(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>flicker_intensity</span>
            <span className={styles.value}>{flicker.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.4}
            step={0.01}
            value={flicker}
            onChange={(e) => setFlicker(parseFloat(e.target.value))}
          />
        </label>

        <div className={styles.colorRow}>
          <span className={styles.colorLabel}>tint</span>
          <div className={styles.colorPills}>
            {TINT_PRESETS.map((p) => (
              <button
                key={p.color}
                type="button"
                className={`${styles.colorPill} ${p.color === tint ? styles.colorPillActive : ""}`}
                style={{ background: p.color }}
                onClick={() => setTint(p.color)}
                aria-label={p.label}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
