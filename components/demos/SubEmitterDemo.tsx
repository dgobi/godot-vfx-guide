"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { ParticleEngine } from "@/lib/particle-engine";
import type {
  EmitterConfig,
} from "@/lib/particle-engine/types";
import styles from "./SubEmitterDemo.module.css";

type Mode = "at-end" | "at-collision" | "at-start";

const MODE_INFO: Record<Mode, { label: string; enumName: string; description: string }> = {
  "at-end": {
    label: "At end",
    enumName: "SUB_EMITTER_AT_END",
    description:
      "Child burst fires when the parent particle dies of old age. Classic fireworks — the rocket trail climbs, then blooms.",
  },
  "at-collision": {
    label: "At collision",
    enumName: "SUB_EMITTER_AT_COLLISION",
    description:
      "Child fires when the parent hits a collider (a ceiling, ground, or obstacle). Used for splats, impacts, sticky debris.",
  },
  "at-start": {
    label: "At start",
    enumName: "SUB_EMITTER_AT_START",
    description:
      "Child fires the moment the parent is born. Useful for layered looks — a bright flash at spawn alongside the slower main particle.",
  },
};

// ============================================================
// Parent: upward-climbing "rocket" trail
// ============================================================

function parentConfig(): EmitterConfig {
  return {
    amount: 12,
    lifetime: 1.4,
    oneShot: false,
    explosiveness: 0,
    preprocess: 0.2,
    material: {
      emissionShape: "point",
      direction: { x: 0, y: -1 },
      spread: 12,
      initialVelocity: { min: 140, max: 170 },
      gravity: { x: 0, y: 60 },
      damping: { min: 0.1, max: 0.2 },
      dampingAsFriction: true,
      angularVelocity: { min: 0, max: 0 },
      linearAccel: { min: 0, max: 0 },
      radialAccel: { min: 0, max: 0 },
      tangentialAccel: { min: 0, max: 0 },
      scale: { min: 4, max: 6 },
      scaleCurve: [1, 1, 0.9, 0.7, 0.3],
      alphaCurve: [1, 1, 1, 0.8, 0.2],
      colorRamp: [
        { offset: 0, color: "#fcd34d" },
        { offset: 0.6, color: "#ff8800" },
        { offset: 1, color: "#662200" },
      ],
      lifetime: 1.4,
      amountRatio: 1,
      interpToEnd: 0,
    },
  };
}

// ============================================================
// Child: radial firework burst — one-shot, explosive
// ============================================================

function childConfig(colorSet: "warm" | "cool"): EmitterConfig {
  const ramp =
    colorSet === "warm"
      ? [
          { offset: 0, color: "#ffffff" },
          { offset: 0.3, color: "#fcd34d" },
          { offset: 1, color: "#dc2626" },
        ]
      : [
          { offset: 0, color: "#ffffff" },
          { offset: 0.3, color: "#22d3ee" },
          { offset: 1, color: "#6d28d9" },
        ];
  return {
    amount: 120,
    lifetime: 1.4,
    oneShot: true,
    explosiveness: 1,
    preprocess: 0,
    material: {
      emissionShape: "point",
      direction: { x: 0, y: -1 },
      spread: 180,
      initialVelocity: { min: 90, max: 180 },
      gravity: { x: 0, y: 70 },
      damping: { min: 0.5, max: 1.2 },
      dampingAsFriction: true,
      angularVelocity: { min: 0, max: 0 },
      linearAccel: { min: 0, max: 0 },
      radialAccel: { min: 0, max: 0 },
      tangentialAccel: { min: 0, max: 0 },
      scale: { min: 5, max: 9 },
      scaleCurve: [1, 0.9, 0.6, 0.3, 0],
      alphaCurve: [0, 1, 1, 0.6, 0],
      colorRamp: ramp,
      lifetime: 1.4,
      amountRatio: 1,
      interpToEnd: 0,
    },
  };
}

export function SubEmitterDemo() {
  const [mode, setMode] = useState<Mode>("at-end");
  const parentRef = useRef<HTMLCanvasElement | null>(null);
  const childRef = useRef<HTMLCanvasElement | null>(null);

  const parentEngineRef = useRef<ParticleEngine | null>(null);
  const childEngineRef = useRef<ParticleEngine | null>(null);

  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Build engines once; scheduler will fire child bursts per the mode.
  useEffect(() => {
    const parentCanvas = parentRef.current;
    const childCanvas = childRef.current;
    if (!parentCanvas || !childCanvas) return;

    const parent = new ParticleEngine(parentCanvas, {
      emitter: parentConfig(),
      seed: 5,
      blendMode: "add",
      origin: { x: 240, y: 260 },
    });
    const child = new ParticleEngine(childCanvas, {
      emitter: childConfig("warm"),
      seed: 6,
      blendMode: "add",
    });
    parentEngineRef.current = parent;
    childEngineRef.current = child;
    parent.start();
    child.start();

    // Scheduler — fires child bursts at pseudo-random positions matching
    // the parent's behavior under each mode.
    let rafId = 0;
    let lastTriggerTs = 0;
    const tick = (ts: number) => {
      const dt = ts - lastTriggerTs;
      const currentMode = modeRef.current;
      const cadence =
        currentMode === "at-start"
          ? 1600
          : currentMode === "at-collision"
            ? 1000
            : 1500;
      if (lastTriggerTs === 0 || dt > cadence) {
        lastTriggerTs = ts;
        triggerBurst(currentMode);
      }
      rafId = requestAnimationFrame(tick);
    };

    function triggerBurst(m: Mode) {
      const engine = childEngineRef.current;
      if (!engine) return;
      const x = 120 + Math.random() * 240;
      const y =
        m === "at-end"
          ? 60 + Math.random() * 40
          : m === "at-collision"
            ? 20 + Math.random() * 20
            : 240 + Math.random() * 20;
      engine.setOrigin({ x, y });
      engine.emitter.material.colorRamp =
        childConfig(Math.random() < 0.5 ? "warm" : "cool").material.colorRamp;
      engine.restart();
    }

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      parent.dispose();
      child.dispose();
      parentEngineRef.current = null;
      childEngineRef.current = null;
    };
  }, []);

  const info = MODE_INFO[mode];

  return (
    <div className={styles.root}>
      <div className={styles.pills} role="radiogroup" aria-label="Sub-emitter mode">
        {(Object.keys(MODE_INFO) as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={m === mode}
            className={`${styles.pill} ${m === mode ? styles.pillActive : ""}`}
            onClick={() => setMode(m)}
          >
            {MODE_INFO[m].label}
          </button>
        ))}
      </div>

      <div className={styles.stage}>
        <canvas
          ref={parentRef}
          className={styles.canvas}
          width={480}
          height={280}
          aria-label="Parent particle trail"
        />
        <canvas
          ref={childRef}
          className={`${styles.canvas} ${styles.childCanvas}`}
          width={480}
          height={280}
          aria-label="Child burst"
        />
        {mode === "at-collision" && (
          <div className={styles.ceiling} aria-hidden>
            <span className={styles.ceilingLabel}>collision plane</span>
          </div>
        )}
      </div>

      <div className={styles.readout}>
        <code className={styles.enum}>{info.enumName}</code>
        <p className={styles.desc}>{info.description}</p>
      </div>
    </div>
  );
}
