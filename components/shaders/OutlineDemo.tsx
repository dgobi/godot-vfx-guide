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
  uniform float u_thickness;
  uniform vec3 u_outline_color;
  uniform float u_use_8tap;

  void main() {
    vec4 source = texture2D(u_tex, v_uv);
    vec2 px = vec2(u_thickness / 256.0);

    float n = texture2D(u_tex, v_uv + vec2(0.0, -px.y)).a;
    float s = texture2D(u_tex, v_uv + vec2(0.0,  px.y)).a;
    float e = texture2D(u_tex, v_uv + vec2( px.x, 0.0)).a;
    float w = texture2D(u_tex, v_uv + vec2(-px.x, 0.0)).a;
    float neighbor = max(max(n, s), max(e, w));

    if (u_use_8tap > 0.5) {
      float ne = texture2D(u_tex, v_uv + vec2( px.x, -px.y)).a;
      float nw = texture2D(u_tex, v_uv + vec2(-px.x, -px.y)).a;
      float se = texture2D(u_tex, v_uv + vec2( px.x,  px.y)).a;
      float sw = texture2D(u_tex, v_uv + vec2(-px.x,  px.y)).a;
      neighbor = max(neighbor, max(max(ne, nw), max(se, sw)));
    }

    if (source.a < 0.1 && neighbor > 0.1) {
      gl_FragColor = vec4(u_outline_color, neighbor);
    } else {
      gl_FragColor = source;
    }
  }
`;

const COLOR_PRESETS = [
  { label: "Cyan", color: "#22d3ee" },
  { label: "Magenta", color: "#e879f9" },
  { label: "Lime", color: "#bef264" },
  { label: "White", color: "#ffffff" },
];

export function OutlineDemo() {
  const [thickness, setThickness] = useState(3);
  const [color, setColor] = useState("#22d3ee");
  const [use8Tap, setUse8Tap] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shaderRef = useRef<ShaderCanvas | null>(null);
  const stateRef = useRef({ thickness, color, use8Tap });
  stateRef.current = { thickness, color, use8Tap };

  const fps = useFps();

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
          u_thickness: s.thickness,
          u_outline_color: hexToRgb(s.color),
          u_use_8tap: s.use8Tap ? 1.0 : 0.0,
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
            <span>outline_thickness</span>
            <span className={styles.value}>{thickness.toFixed(1)} px</span>
          </div>
          <input
            type="range"
            min={0}
            max={8}
            step={0.1}
            value={thickness}
            onChange={(e) => setThickness(parseFloat(e.target.value))}
          />
        </label>

        <div className={styles.colorRow}>
          <span className={styles.colorLabel}>outline_color</span>
          <div className={styles.colorPills}>
            {COLOR_PRESETS.map((p) => (
              <button
                key={p.color}
                type="button"
                className={`${styles.colorPill} ${p.color === color ? styles.colorPillActive : ""}`}
                style={{ background: p.color }}
                onClick={() => setColor(p.color)}
                aria-label={p.label}
                title={p.label}
              />
            ))}
          </div>
        </div>

        <div className={styles.pillRow}>
          <span className={styles.colorLabel}>mode</span>
          <div className={styles.pills}>
            <button
              type="button"
              className={`${styles.pill} ${!use8Tap ? styles.pillActive : ""}`}
              onClick={() => setUse8Tap(false)}
            >
              4-TAP
            </button>
            <button
              type="button"
              className={`${styles.pill} ${use8Tap ? styles.pillActive : ""}`}
              onClick={() => setUse8Tap(true)}
            >
              8-TAP
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
