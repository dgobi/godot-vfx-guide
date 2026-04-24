"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ParticleEngine } from "@/lib/particle-engine";
import type {
  ColorStop,
  EmitterConfig,
} from "@/lib/particle-engine/types";
import styles from "./LifetimeCurveEditor.module.css";

// ============================================================
// Presets — shape-named curves and evocatively-named ramps.
// ============================================================

const SCALE_CURVES: Record<string, number[]> = {
  constant: [1, 1, 1, 1, 1],
  "fade-out": [1, 0.9, 0.7, 0.4, 0],
  peak: [0.2, 0.8, 1, 0.6, 0],
  "ramp-in-out": [0, 0.7, 1, 0.7, 0],
  grow: [0, 0.3, 0.6, 0.8, 1],
  "pop-shrink": [0, 1.2, 1, 0.8, 0],
};

const ALPHA_CURVES: Record<string, number[]> = {
  "solid-fade": [1, 1, 1, 0.6, 0],
  "ramp-in-out": [0, 1, 1, 0.6, 0],
  "hard-fade": [1, 1, 1, 1, 0],
  "fade-in": [0, 0.5, 0.8, 0.9, 1],
  flicker: [1, 0.4, 1, 0.2, 0],
};

const COLOR_RAMPS: Record<string, ColorStop[]> = {
  "cyan-magenta": [
    { offset: 0, color: "#22d3ee" },
    { offset: 1, color: "#e879f9" },
  ],
  flame: [
    { offset: 0, color: "#fff2a6" },
    { offset: 0.4, color: "#ff8800" },
    { offset: 1, color: "#2a0000" },
  ],
  spark: [
    { offset: 0, color: "#ffffff" },
    { offset: 0.3, color: "#fcd34d" },
    { offset: 1, color: "#ff4400" },
  ],
  smoke: [
    { offset: 0, color: "#c0c0c5" },
    { offset: 1, color: "#2a2a34" },
  ],
  magic: [
    { offset: 0, color: "#bef264" },
    { offset: 0.5, color: "#e879f9" },
    { offset: 1, color: "#22d3ee" },
  ],
  heat: [
    { offset: 0, color: "#ffeb9c" },
    { offset: 0.3, color: "#f97316" },
    { offset: 0.7, color: "#dc2626" },
    { offset: 1, color: "#1f0a0a" },
  ],
};

function makeConfig(
  scaleKey: keyof typeof SCALE_CURVES,
  alphaKey: keyof typeof ALPHA_CURVES,
  rampKey: keyof typeof COLOR_RAMPS,
): EmitterConfig {
  return {
    amount: 200,
    lifetime: 1.6,
    oneShot: false,
    explosiveness: 0,
    preprocess: 0.6,
    material: {
      emissionShape: "sphere",
      emissionSphereRadius: 6,
      direction: { x: 0, y: -1 },
      spread: 25,
      initialVelocity: { min: 70, max: 140 },
      gravity: { x: 0, y: 40 },
      damping: { min: 0.2, max: 0.5 },
      dampingAsFriction: true,
      angularVelocity: { min: 0, max: 0 },
      linearAccel: { min: 0, max: 0 },
      radialAccel: { min: 0, max: 0 },
      tangentialAccel: { min: 0, max: 0 },
      scale: { min: 8, max: 14 },
      scaleCurve: SCALE_CURVES[scaleKey],
      alphaCurve: ALPHA_CURVES[alphaKey],
      colorRamp: COLOR_RAMPS[rampKey],
      lifetime: 1.6,
      amountRatio: 1,
      interpToEnd: 0,
    },
  };
}

export function LifetimeCurveEditor() {
  const [scaleKey, setScaleKey] = useState<keyof typeof SCALE_CURVES>("peak");
  const [alphaKey, setAlphaKey] = useState<keyof typeof ALPHA_CURVES>("ramp-in-out");
  const [rampKey, setRampKey] = useState<keyof typeof COLOR_RAMPS>("flame");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ParticleEngine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ParticleEngine(canvas, {
      emitter: makeConfig(scaleKey, alphaKey, rampKey),
      seed: 4,
      blendMode: "add",
    });
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Mutate the live material when presets change so we don't tear down
  // the whole canvas each click.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.emitter.material.scaleCurve = SCALE_CURVES[scaleKey];
    engine.emitter.material.alphaCurve = ALPHA_CURVES[alphaKey];
    engine.emitter.material.colorRamp = COLOR_RAMPS[rampKey];
  }, [scaleKey, alphaKey, rampKey]);

  return (
    <div className={styles.root}>
      <div className={styles.stage}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={480}
          height={240}
        />
      </div>

      <div className={styles.grid}>
        <CurveControl
          title="scale_curve"
          options={SCALE_CURVES}
          value={scaleKey}
          onChange={setScaleKey}
          accent="cyan"
          minRange={0}
          maxRange={1.3}
        />
        <CurveControl
          title="alpha_curve"
          options={ALPHA_CURVES}
          value={alphaKey}
          onChange={setAlphaKey}
          accent="cyan"
          minRange={0}
          maxRange={1}
        />
        <RampControl
          title="color_ramp"
          options={COLOR_RAMPS}
          value={rampKey}
          onChange={setRampKey}
        />
      </div>
    </div>
  );
}

function CurveControl<T extends string>({
  title,
  options,
  value,
  onChange,
  minRange,
  maxRange,
}: {
  title: string;
  options: Record<T, number[]>;
  value: T;
  onChange: (v: T) => void;
  accent: "cyan" | "magenta";
  minRange: number;
  maxRange: number;
}) {
  const samples = options[value];
  const path = useMemo(() => curvePath(samples, minRange, maxRange), [samples, minRange, maxRange]);

  return (
    <div className={styles.control}>
      <div className={styles.controlHead}>
        <span className={styles.controlTitle}>{title}</span>
      </div>
      <div className={styles.graph}>
        <svg viewBox="0 0 100 48" className={styles.graphSvg} preserveAspectRatio="none" aria-hidden>
          <line x1="0" y1="44" x2="100" y2="44" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
          <line x1="0" y1="24" x2="100" y2="24" stroke="rgba(255,255,255,0.04)" strokeWidth="0.8" strokeDasharray="2 2" />
          <path d={path} fill="none" stroke="var(--cyan)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className={styles.presetRow}>
        {(Object.keys(options) as T[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`${styles.preset} ${key === value ? styles.presetActive : ""}`}
            onClick={() => onChange(key)}
          >
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}

function RampControl({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: Record<string, ColorStop[]>;
  value: string;
  onChange: (v: string) => void;
}) {
  const gradient = useMemo(() => gradientCss(options[value]), [options, value]);

  return (
    <div className={styles.control}>
      <div className={styles.controlHead}>
        <span className={styles.controlTitle}>{title}</span>
      </div>
      <div className={styles.rampBar} style={{ background: gradient }} />
      <div className={styles.presetRow}>
        {Object.keys(options).map((key) => (
          <button
            key={key}
            type="button"
            className={`${styles.preset} ${key === value ? styles.presetActive : ""}`}
            onClick={() => onChange(key)}
          >
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}

function curvePath(samples: number[], min: number, max: number): string {
  if (samples.length === 0) return "";
  const n = samples.length - 1;
  const range = max - min || 1;
  return samples
    .map((s, i) => {
      const x = (i / n) * 100;
      const y = 44 - ((s - min) / range) * 40;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function gradientCss(ramp: ColorStop[]): string {
  const stops = ramp
    .map((s) => `${s.color} ${(s.offset * 100).toFixed(1)}%`)
    .join(", ");
  return `linear-gradient(90deg, ${stops})`;
}
