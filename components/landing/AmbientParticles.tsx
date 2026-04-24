"use client";

import { useEffect, useRef } from "react";
import { ParticleEngine } from "@/lib/particle-engine";
import type { EmitterConfig } from "@/lib/particle-engine/types";

/** Quiet upward-drifting sparkles behind the landing hero. Decorative. */
const AMBIENT_EMITTER: EmitterConfig = {
  amount: 140,
  lifetime: 3.4,
  oneShot: false,
  explosiveness: 0,
  preprocess: 3,
  material: {
    emissionShape: "box",
    emissionBoxExtents: { x: 320, y: 8 },
    direction: { x: 0, y: -1 },
    spread: 18,
    initialVelocity: { min: 14, max: 36 },
    gravity: { x: 0, y: -6 },
    damping: { min: 0.2, max: 0.5 },
    dampingAsFriction: true,
    angularVelocity: { min: 0, max: 0 },
    linearAccel: { min: 0, max: 0 },
    radialAccel: { min: 0, max: 0 },
    tangentialAccel: { min: 0, max: 0 },
    scale: { min: 2, max: 5 },
    scaleCurve: [0.3, 0.8, 1, 0.7, 0],
    alphaCurve: [0, 0.55, 0.6, 0.35, 0],
    colorRamp: [
      { offset: 0, color: "#22d3ee" },
      { offset: 0.5, color: "#e879f9" },
      { offset: 1, color: "#2a0a4a" },
    ],
    lifetime: 3.4,
    amountRatio: 1,
    interpToEnd: 0,
  },
};

export function AmbientParticles({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ParticleEngine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ParticleEngine(canvas, {
      emitter: AMBIENT_EMITTER,
      seed: 42,
      blendMode: "add",
    });
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={1200}
      height={420}
      aria-hidden
    />
  );
}
