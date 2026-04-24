"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ShaderCanvas,
  hexToRgb,
} from "@/lib/shader-canvas/shader-canvas";
import { useFps } from "./fps-hook";
import styles from "./shader-demo.module.css";

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform float u_time;
  uniform vec3 u_shield_color;
  uniform float u_rim_width;
  uniform float u_rim_strength;
  uniform float u_scroll_speed;
  uniform vec2 u_impact_uv;
  uniform float u_impact_time;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec2 centered = v_uv - vec2(0.5);
    float dist = length(centered) * 2.0;
    if (dist > 1.0) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float rim = smoothstep(1.0 - u_rim_width, 1.0, dist);
    rim = pow(rim, 2.0);

    float scroll = hash(floor(v_uv * 32.0 + u_time * u_scroll_speed));
    float energy = 0.6 + 0.4 * scroll;

    float impact_dist = distance(v_uv, u_impact_uv);
    float ripple_radius = u_impact_time * 0.8;
    float ripple_band = smoothstep(0.06, 0.0, abs(impact_dist - ripple_radius));
    float ripple_fade = smoothstep(2.0, 0.0, u_impact_time);
    float ripple = ripple_band * ripple_fade * 2.5;

    float intensity = rim * u_rim_strength * energy + ripple;
    gl_FragColor = vec4(u_shield_color * intensity, intensity);
  }
`;

const COLOR_PRESETS = [
  { label: "Cyan", color: "#7bdfff" },
  { label: "Magenta", color: "#ff8dff" },
  { label: "Gold", color: "#ffd77a" },
];

export function ShieldBubbleDemo() {
  const [rimWidth, setRimWidth] = useState(0.2);
  const [rimStrength, setRimStrength] = useState(2.2);
  const [scrollSpeed, setScrollSpeed] = useState(0.4);
  const [color, setColor] = useState("#7bdfff");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const impactRef = useRef({ uv: { x: 0.5, y: 0.5 }, startTime: 0 });

  const stateRef = useRef({ rimWidth, rimStrength, scrollSpeed, color });
  stateRef.current = { rimWidth, rimStrength, scrollSpeed, color };

  const fps = useFps();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const shader = new ShaderCanvas({
      canvas,
      fragment: FRAGMENT_SHADER,
      getUniforms: (time) => {
        const s = stateRef.current;
        const i = impactRef.current;
        const impactElapsed = i.startTime > 0 ? time - i.startTime : 99;
        return {
          u_shield_color: hexToRgb(s.color),
          u_rim_width: s.rimWidth,
          u_rim_strength: s.rimStrength,
          u_scroll_speed: s.scrollSpeed,
          u_impact_uv: [i.uv.x, i.uv.y],
          u_impact_time: Math.min(1.5, Math.max(0, impactElapsed)),
        };
      },
    });
    shader.start();
    return () => shader.dispose();
  }, []);

  const handleImpact = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    // UV flipped vertically because WebGL origin is bottom-left
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1 - (e.clientY - rect.top) / rect.height;
    impactRef.current = {
      uv: { x, y },
      startTime: performance.now() / 1000,
    };
  }, []);

  return (
    <div className={styles.root}>
      <div
        ref={stageRef}
        className={`${styles.stage} ${styles.stageClickable}`}
        onPointerDown={handleImpact}
      >
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={240}
          height={240}
        />
        <div className={styles.fpsReadout}>{fps} fps</div>
        <div className={styles.interactHint}>click to impact</div>
      </div>

      <div className={styles.controls}>
        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>rim_width</span>
            <span className={styles.value}>{rimWidth.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={0.5}
            step={0.01}
            value={rimWidth}
            onChange={(e) => setRimWidth(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>rim_strength</span>
            <span className={styles.value}>{rimStrength.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={4}
            step={0.1}
            value={rimStrength}
            onChange={(e) => setRimStrength(parseFloat(e.target.value))}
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
            max={2}
            step={0.05}
            value={scrollSpeed}
            onChange={(e) => setScrollSpeed(parseFloat(e.target.value))}
          />
        </label>

        <div className={styles.colorRow}>
          <span className={styles.colorLabel}>shield_color</span>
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
      </div>
    </div>
  );
}
