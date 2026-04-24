"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ParticleEngine } from "@/lib/particle-engine";
import type {
  Attractor,
  BlendMode,
  EmitterConfig,
  Vec2,
} from "@/lib/particle-engine/types";
import styles from "./RecipePreview.module.css";

/**
 * Shared preview shell for every recipe page. The emitter config is the
 * recipe — everything here is a thin wrapper around ParticleEngine.
 */
export function RecipePreview({
  emitter,
  blendMode = "add",
  seed = 1,
  origin,
  attractors,
  height = 260,
  restartEvery,
}: {
  emitter: EmitterConfig;
  blendMode?: BlendMode;
  seed?: number;
  origin?: Vec2;
  attractors?: Attractor[];
  height?: number;
  /** For one-shot recipes: auto-restart every N seconds so the preview loops. */
  restartEvery?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ParticleEngine | null>(null);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ParticleEngine(canvas, {
      emitter,
      seed,
      blendMode,
      origin,
      attractors,
    });
    engineRef.current = engine;
    engine.start();
    setActive(true);

    let loopId: number | undefined;
    if (restartEvery && restartEvery > 0) {
      loopId = window.setInterval(() => {
        engine.restart();
      }, restartEvery * 1000);
    }

    return () => {
      if (loopId) window.clearInterval(loopId);
      engine.dispose();
      engineRef.current = null;
    };
    // Emitter is expected to be stable per recipe instance; callers shouldn't
    // rebuild the object every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const replay = useCallback(() => {
    engineRef.current?.restart();
    setActive(true);
  }, []);

  return (
    <div className={styles.root}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        style={{ height }}
        width={480}
        height={height}
        aria-label="Recipe preview"
      />
      <button
        type="button"
        className={styles.replayBtn}
        onClick={replay}
        aria-label="Replay"
      >
        ↻ Replay
      </button>
    </div>
  );
}
