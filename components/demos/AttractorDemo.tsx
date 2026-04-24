"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { ParticleEngine } from "@/lib/particle-engine";
import type {
  Attractor,
  EmitterConfig,
} from "@/lib/particle-engine/types";
import styles from "./AttractorDemo.module.css";

const CANVAS_W = 480;
const CANVAS_H = 300;

function makeConfig(): EmitterConfig {
  return {
    amount: 300,
    lifetime: 2.5,
    oneShot: false,
    explosiveness: 0,
    preprocess: 1,
    material: {
      emissionShape: "box",
      emissionBoxExtents: { x: CANVAS_W / 2, y: 4 },
      direction: { x: 0, y: 1 },
      spread: 10,
      initialVelocity: { min: 60, max: 110 },
      gravity: { x: 0, y: 30 },
      damping: { min: 0, max: 0.1 },
      dampingAsFriction: true,
      angularVelocity: { min: 0, max: 0 },
      linearAccel: { min: 0, max: 0 },
      radialAccel: { min: 0, max: 0 },
      tangentialAccel: { min: 0, max: 0 },
      scale: { min: 3, max: 5 },
      scaleCurve: [0.5, 1, 1, 0.9, 0],
      alphaCurve: [0, 1, 1, 1, 0],
      colorRamp: [
        { offset: 0, color: "#22d3ee" },
        { offset: 0.5, color: "#e879f9" },
        { offset: 1, color: "#6d28d9" },
      ],
      lifetime: 2.5,
      amountRatio: 1,
      interpToEnd: 0,
    },
  };
}

export function AttractorDemo() {
  const [strength, setStrength] = useState(180);
  const [radius, setRadius] = useState(140);
  const [pos, setPos] = useState({ x: CANVAS_W / 2, y: CANVAS_H / 2 });
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ParticleEngine | null>(null);

  // Attractor reference stays stable so we can mutate its fields
  // without retriggering the engine.
  const attractorRef = useRef<Attractor>({
    position: { x: pos.x, y: pos.y },
    radius,
    strength,
  });

  // Keep the attractor ref in sync with state (mutation is fine —
  // the engine reads the same object every tick).
  useEffect(() => {
    const a = attractorRef.current;
    a.position.x = pos.x;
    a.position.y = pos.y;
    a.radius = radius;
    a.strength = strength;
  }, [pos, radius, strength]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ParticleEngine(canvas, {
      emitter: makeConfig(),
      seed: 7,
      blendMode: "add",
      origin: { x: CANVAS_W / 2, y: 6 },
      attractors: [attractorRef.current],
    });
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Pointer handlers map stage coords → canvas coords.
  const pointerToCanvas = useCallback((clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((clientY - rect.top) / rect.height) * CANVAS_H;
    return {
      x: Math.max(0, Math.min(CANVAS_W, x)),
      y: Math.max(0, Math.min(CANVAS_H, y)),
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    setDragging(true);
    const c = pointerToCanvas(e.clientX, e.clientY);
    if (c) setPos(c);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const c = pointerToCanvas(e.clientX, e.clientY);
    if (c) setPos(c);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
    setDragging(false);
  };

  const reset = () => {
    setStrength(180);
    setRadius(140);
    setPos({ x: CANVAS_W / 2, y: CANVAS_H / 2 });
  };

  return (
    <div className={styles.root}>
      <div
        className={styles.stage}
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={CANVAS_W}
          height={CANVAS_H}
        />
        <div
          className={styles.attractorDot}
          style={{
            left: `${(pos.x / CANVAS_W) * 100}%`,
            top: `${(pos.y / CANVAS_H) * 100}%`,
            width: `${(radius * 2 * 100) / CANVAS_W}%`,
            borderColor: strength >= 0 ? "var(--cyan)" : "var(--magenta)",
          }}
          aria-hidden
        />
        <div
          className={styles.hint}
          style={{
            left: `${(pos.x / CANVAS_W) * 100}%`,
            top: `${(pos.y / CANVAS_H) * 100}%`,
          }}
        >
          drag me
        </div>
      </div>

      <div className={styles.controls}>
        <label className={styles.control}>
          <div className={styles.controlHead}>
            <span className={styles.controlLabel}>strength</span>
            <span
              className={`${styles.controlValue} ${strength < 0 ? styles.valueNeg : ""}`}
            >
              {strength > 0 ? `+${strength}` : strength}
              <span className={styles.controlHint}>
                {strength > 0 ? "attract" : strength < 0 ? "repel" : "neutral"}
              </span>
            </span>
          </div>
          <input
            type="range"
            min={-300}
            max={300}
            step={10}
            value={strength}
            onChange={(e) => setStrength(parseInt(e.target.value))}
            className={styles.slider}
          />
        </label>

        <label className={styles.control}>
          <div className={styles.controlHead}>
            <span className={styles.controlLabel}>radius</span>
            <span className={styles.controlValue}>{radius}</span>
          </div>
          <input
            type="range"
            min={40}
            max={300}
            step={5}
            value={radius}
            onChange={(e) => setRadius(parseInt(e.target.value))}
            className={styles.slider}
          />
        </label>

        <button className={styles.resetBtn} type="button" onClick={reset}>
          Reset
        </button>
      </div>
    </div>
  );
}
