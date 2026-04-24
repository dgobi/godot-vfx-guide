"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ShaderCanvas } from "@/lib/shader-canvas/shader-canvas";
import { makeTestSpriteCanvas } from "@/lib/shader-canvas/sprite";
import styles from "./HitFlashDemo.module.css";

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform float u_flash;

  void main() {
    vec4 col = texture2D(u_tex, v_uv);
    // Mix toward white by u_flash; keep the sprite's alpha intact.
    vec3 mixed = mix(col.rgb, vec3(1.0), u_flash);
    gl_FragColor = vec4(mixed, col.a);
  }
`;

type FlashState = {
  peak: number;
  durationMs: number;
  startTs: number;
  value: number;
};

export function HitFlashDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shaderRef = useRef<ShaderCanvas | null>(null);
  const flashRef = useRef<FlashState>({
    peak: 0.85,
    durationMs: 150,
    startTs: 0,
    value: 0,
  });

  const [intensity, setIntensity] = useState(0.85);
  const [durationMs, setDurationMs] = useState(150);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sprite = makeTestSpriteCanvas(256, "#8aa4cc");

    const shader = new ShaderCanvas({
      canvas,
      fragment: FRAGMENT_SHADER,
      texture: sprite,
      getUniforms: () => {
        const state = flashRef.current;
        if (state.startTs > 0) {
          const elapsed = performance.now() - state.startTs;
          const t = Math.min(1, elapsed / state.durationMs);
          // Ease-out cubic ramp toward 0
          state.value = state.peak * Math.pow(1 - t, 3);
          if (t >= 1) {
            state.value = 0;
            state.startTs = 0;
          }
        }
        return { u_flash: state.value };
      },
    });

    shaderRef.current = shader;
    shader.start();

    // Auto-fire a welcome flash so users see the effect without interaction.
    const id = window.setTimeout(() => triggerFlash(), 400);

    return () => {
      window.clearTimeout(id);
      shader.dispose();
      shaderRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the flash configuration in sync with the sliders.
  useEffect(() => {
    flashRef.current.peak = intensity;
  }, [intensity]);

  useEffect(() => {
    flashRef.current.durationMs = durationMs;
  }, [durationMs]);

  const triggerFlash = useCallback(() => {
    flashRef.current.startTs = performance.now();
  }, []);

  return (
    <div className={styles.root}>
      <button
        type="button"
        className={styles.stage}
        onClick={triggerFlash}
        aria-label="Trigger hit flash"
      >
        <canvas ref={canvasRef} className={styles.canvas} width={280} height={280} />
        <span className={styles.hint}>click to hit</span>
      </button>

      <div className={styles.controls}>
        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>flash_amount peak</span>
            <span className={styles.value}>{intensity.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={intensity}
            onChange={(e) => setIntensity(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>duration</span>
            <span className={styles.value}>{durationMs} ms</span>
          </div>
          <input
            type="range"
            min={50}
            max={500}
            step={10}
            value={durationMs}
            onChange={(e) => setDurationMs(parseInt(e.target.value))}
          />
        </label>

        <button type="button" className={styles.fireBtn} onClick={triggerFlash}>
          ▸ FIRE
        </button>
      </div>
    </div>
  );
}
