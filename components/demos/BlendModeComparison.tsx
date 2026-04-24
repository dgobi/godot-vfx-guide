"use client";

import { useEffect, useRef } from "react";
import { ParticleEngine } from "@/lib/particle-engine";
import type {
  BlendMode,
  EmitterConfig,
  EngineOptions,
} from "@/lib/particle-engine/types";
import styles from "./BlendModeComparison.module.css";

/** Same material across all four panels — only blend mode changes. */
function sparkEmitterConfig(): EmitterConfig {
  return {
    amount: 260,
    lifetime: 1.1,
    oneShot: false,
    explosiveness: 0,
    preprocess: 0.6,
    material: {
      emissionShape: "point",
      direction: { x: 0, y: -1 },
      spread: 180,
      initialVelocity: { min: 40, max: 120 },
      gravity: { x: 0, y: 60 },
      damping: { min: 0.2, max: 0.6 },
      dampingAsFriction: true,
      angularVelocity: { min: 0, max: 0 },
      linearAccel: { min: 0, max: 0 },
      radialAccel: { min: 0, max: 0 },
      tangentialAccel: { min: 0, max: 0 },
      scale: { min: 6, max: 10 },
      scaleCurve: [1, 0.9, 0.7, 0.3, 0],
      colorRamp: [
        { offset: 0, color: "#e879f9" },
        { offset: 0.45, color: "#22d3ee" },
        { offset: 1, color: "#0a1a2a" },
      ],
      alphaCurve: [0, 1, 1, 0.6, 0],
      lifetime: 1.1,
      amountRatio: 1,
      interpToEnd: 0,
    },
  };
}

const PANELS: Array<{ label: string; blend: BlendMode; hint: string }> = [
  { label: "Mix", blend: "normal", hint: "Default. Respects alpha compositing." },
  { label: "Add", blend: "add", hint: "Bright pools where particles overlap." },
  {
    label: "Multiply",
    blend: "multiply",
    hint: "Darkens under overlap — rarer but handy for shadows.",
  },
  { label: "Screen", blend: "screen", hint: "Softer bloom than Add, clamps at white." },
];

export function BlendModeComparison() {
  return (
    <div className={styles.grid}>
      {PANELS.map((p, idx) => (
        <BlendPanel key={p.blend} label={p.label} hint={p.hint} blend={p.blend} seed={idx + 1} />
      ))}
    </div>
  );
}

function BlendPanel({
  label,
  hint,
  blend,
  seed,
}: {
  label: string;
  hint: string;
  blend: BlendMode;
  seed: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ParticleEngine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const options: EngineOptions = {
      emitter: sparkEmitterConfig(),
      seed,
      blendMode: blend,
    };
    const engine = new ParticleEngine(canvas, options);
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [blend, seed]);

  return (
    <figure className={styles.panel}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        width={240}
        height={220}
        aria-label={`${label} blend mode preview`}
      />
      <figcaption className={styles.caption}>
        <div className={styles.labelRow}>
          <span className={styles.label}>{label}</span>
          <span className={styles.enum}>BLEND_MODE_{label.toUpperCase()}</span>
        </div>
        <p className={styles.hint}>{hint}</p>
      </figcaption>
    </figure>
  );
}
