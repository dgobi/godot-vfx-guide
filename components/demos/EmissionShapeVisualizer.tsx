"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ParticleEngine } from "@/lib/particle-engine";
import type {
  EmissionShape,
  EmitterConfig,
} from "@/lib/particle-engine/types";
import styles from "./EmissionShapeVisualizer.module.css";

type ShapeKey = "point" | "sphere" | "box" | "ring";

const SHAPE_INFO: Record<
  ShapeKey,
  { label: string; enumName: string; description: string }
> = {
  point: {
    label: "Point",
    enumName: "EMISSION_SHAPE_POINT",
    description: "All particles spawn at the emitter origin. Use with high spread for explosions, low spread for tight jets.",
  },
  sphere: {
    label: "Sphere",
    enumName: "EMISSION_SHAPE_SPHERE",
    description: "Uniform inside a disc (2D). Good base for any effect that should have visible spawn volume — dust plumes, magic auras.",
  },
  box: {
    label: "Box",
    enumName: "EMISSION_SHAPE_BOX",
    description: "Uniform inside a rectangle. Rain, snow, fire base. Pairs well with a narrow direction cone pointing up or down.",
  },
  ring: {
    label: "Ring",
    enumName: "EMISSION_SHAPE_RING",
    description: "Uniform inside an annulus (inner..outer radius). Portal rings, shockwaves, magical runes.",
  },
};

function makeConfig(shape: ShapeKey): EmitterConfig {
  return {
    amount: 220,
    lifetime: 1.6,
    oneShot: false,
    explosiveness: 0,
    preprocess: 0.8,
    material: {
      emissionShape: shape,
      emissionSphereRadius: 40,
      emissionBoxExtents: { x: 90, y: 50 },
      emissionRingRadius: { inner: 45, outer: 65 },
      direction: { x: 0, y: -1 },
      spread: shape === "point" ? 30 : 5,
      initialVelocity: { min: 30, max: 50 },
      gravity: { x: 0, y: -12 },
      damping: { min: 0.4, max: 0.8 },
      dampingAsFriction: true,
      angularVelocity: { min: 0, max: 0 },
      linearAccel: { min: 0, max: 0 },
      radialAccel: { min: 0, max: 0 },
      tangentialAccel: { min: 0, max: 0 },
      scale: { min: 4, max: 8 },
      scaleCurve: [1, 0.8, 0.5, 0.2, 0],
      alphaCurve: [0, 1, 1, 0.6, 0],
      colorRamp: [
        { offset: 0, color: "#22d3ee" },
        { offset: 1, color: "#e879f9" },
      ],
      lifetime: 1.6,
      amountRatio: 1,
      interpToEnd: 0,
    },
  };
}

export function EmissionShapeVisualizer() {
  const [shape, setShape] = useState<ShapeKey>("sphere");
  const [showOverlay, setShowOverlay] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ParticleEngine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ParticleEngine(canvas, {
      emitter: makeConfig(shape),
      seed: 3,
      blendMode: "add",
    });
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [shape]);

  const info = SHAPE_INFO[shape];
  const overlay = useMemo(() => renderOverlay(shape), [shape]);

  return (
    <div className={styles.root}>
      <div className={styles.controls}>
        <div className={styles.pills} role="radiogroup" aria-label="Emission shape">
          {(Object.keys(SHAPE_INFO) as ShapeKey[]).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={s === shape}
              className={`${styles.pill} ${s === shape ? styles.pillActive : ""}`}
              onClick={() => setShape(s)}
            >
              {SHAPE_INFO[s].label}
            </button>
          ))}
        </div>
        <label className={styles.overlayToggle}>
          <input
            type="checkbox"
            checked={showOverlay}
            onChange={(e) => setShowOverlay(e.target.checked)}
          />
          <span>Show emission volume</span>
        </label>
      </div>

      <div className={styles.stage}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={480}
          height={260}
        />
        {showOverlay && (
          <svg className={styles.overlay} viewBox="0 0 480 260" aria-hidden>
            {overlay}
          </svg>
        )}
      </div>

      <div className={styles.readout}>
        <code className={styles.enum}>{info.enumName}</code>
        <p className={styles.desc}>{info.description}</p>
      </div>
    </div>
  );
}

function renderOverlay(shape: ShapeKey) {
  // Canvas is 480x260; engine origin defaults to center = (240, 130).
  const cx = 240;
  const cy = 130;
  switch (shape) {
    case "point":
      return (
        <>
          <circle
            cx={cx}
            cy={cy}
            r={3}
            fill="var(--magenta)"
            stroke="var(--magenta)"
            strokeOpacity={0.4}
            strokeWidth={1}
          />
          <circle
            cx={cx}
            cy={cy}
            r={10}
            fill="none"
            stroke="var(--magenta)"
            strokeOpacity={0.4}
            strokeWidth={1}
            strokeDasharray="2 3"
          />
        </>
      );
    case "sphere":
      return (
        <circle
          cx={cx}
          cy={cy}
          r={40}
          fill="none"
          stroke="var(--magenta)"
          strokeOpacity={0.55}
          strokeWidth={1}
          strokeDasharray="4 3"
        />
      );
    case "box":
      return (
        <rect
          x={cx - 90}
          y={cy - 50}
          width={180}
          height={100}
          fill="none"
          stroke="var(--magenta)"
          strokeOpacity={0.55}
          strokeWidth={1}
          strokeDasharray="4 3"
        />
      );
    case "ring":
      return (
        <>
          <circle
            cx={cx}
            cy={cy}
            r={65}
            fill="none"
            stroke="var(--magenta)"
            strokeOpacity={0.55}
            strokeWidth={1}
            strokeDasharray="4 3"
          />
          <circle
            cx={cx}
            cy={cy}
            r={45}
            fill="none"
            stroke="var(--magenta)"
            strokeOpacity={0.55}
            strokeWidth={1}
            strokeDasharray="4 3"
          />
        </>
      );
  }
}
