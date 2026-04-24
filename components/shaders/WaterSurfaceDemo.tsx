"use client";

import { useEffect, useRef, useState } from "react";
import { ShaderCanvas } from "@/lib/shader-canvas/shader-canvas";
import { useFps } from "./fps-hook";
import styles from "./shader-demo.module.css";

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform float u_time;
  uniform float u_wave_scale;
  uniform float u_wave_speed;
  uniform float u_foam_threshold;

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

  float fbm(vec2 p) {
    float f = 0.0;
    float amp = 0.55;
    for (int i = 0; i < 4; i++) {
      f += amp * value_noise(p);
      p *= 2.05;
      amp *= 0.5;
    }
    return f;
  }

  void main() {
    float na = fbm(v_uv * u_wave_scale + vec2(u_time * u_wave_speed, 0.0));
    float nb = fbm(v_uv * u_wave_scale * 0.7 + vec2(0.0, u_time * u_wave_speed * -0.6));
    float wave = (na + nb) * 0.5;

    vec3 deep = vec3(0.03, 0.1, 0.3);
    vec3 shallow = vec3(0.12, 0.5, 0.75);
    vec3 foam = vec3(0.95, 0.98, 1.0);

    vec3 water = mix(deep, shallow, wave);
    float foam_mask = smoothstep(u_foam_threshold, u_foam_threshold + 0.05, wave);
    water = mix(water, foam, foam_mask);

    gl_FragColor = vec4(water, 1.0);
  }
`;

export function WaterSurfaceDemo() {
  const [waveScale, setWaveScale] = useState(5);
  const [waveSpeed, setWaveSpeed] = useState(0.35);
  const [foamThreshold, setFoamThreshold] = useState(0.82);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ waveScale, waveSpeed, foamThreshold });
  stateRef.current = { waveScale, waveSpeed, foamThreshold };

  const fps = useFps();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const shader = new ShaderCanvas({
      canvas,
      fragment: FRAGMENT_SHADER,
      getUniforms: () => {
        const s = stateRef.current;
        return {
          u_wave_scale: s.waveScale,
          u_wave_speed: s.waveSpeed,
          u_foam_threshold: s.foamThreshold,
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
            <span>wave_scale</span>
            <span className={styles.value}>{waveScale.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={1}
            max={16}
            step={0.5}
            value={waveScale}
            onChange={(e) => setWaveScale(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>wave_speed</span>
            <span className={styles.value}>{waveSpeed.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.05}
            value={waveSpeed}
            onChange={(e) => setWaveSpeed(parseFloat(e.target.value))}
          />
        </label>

        <label className={styles.slider}>
          <div className={styles.sliderHead}>
            <span>foam_threshold</span>
            <span className={styles.value}>{foamThreshold.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={0.98}
            step={0.01}
            value={foamThreshold}
            onChange={(e) => setFoamThreshold(parseFloat(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
}
