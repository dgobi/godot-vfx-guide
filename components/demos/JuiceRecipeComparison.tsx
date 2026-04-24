"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ParticleEngine } from "@/lib/particle-engine";
import type { EmitterConfig } from "@/lib/particle-engine/types";
import { getEased } from "@/lib/easing";
import styles from "./JuiceRecipeComparison.module.css";

/**
 * The flagship for Tips & Tricks per brief §10. Three side-by-side scenes
 * — bare, decent, fully juiced — each with a coin + score counter. Click
 * the scene to "collect." Scene C layers every juice technique the guide
 * covers: elastic scale, gold burst, secondary sparkle, spring counter,
 * text flash, screen shake, hit-stop, flash overlay.
 */

type Handle = {
  play: () => void;
  reset: () => void;
};

// ============================================================
// Helpers
// ============================================================

const SCORE_GAIN = 10;

function Coin({ scale = 1, opacity = 1 }: { scale?: number; opacity?: number }) {
  return (
    <svg
      viewBox="0 0 60 60"
      className={styles.coin}
      style={{
        transform: `scale(${scale})`,
        opacity,
      }}
      aria-hidden
    >
      <defs>
        <radialGradient id="coin-g" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#fff2a6" />
          <stop offset="55%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
      </defs>
      <circle cx="30" cy="30" r="24" fill="url(#coin-g)" />
      <circle cx="30" cy="30" r="24" fill="none" stroke="#c2410c" strokeWidth="1.5" />
      <text
        x="30"
        y="38"
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontSize="24"
        fontWeight="bold"
        fill="#8a4708"
      >
        ★
      </text>
    </svg>
  );
}

function SceneFrame({
  label,
  mood,
  caption,
  children,
  onClick,
}: {
  label: string;
  mood: "bare" | "decent" | "juicy";
  caption: string;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <div className={styles.scene}>
      <div className={`${styles.sceneHead} ${styles[`head_${mood}`]}`}>
        <span className={styles.sceneLabel}>{label}</span>
      </div>
      <button
        type="button"
        className={`${styles.sceneStage} ${styles[`stage_${mood}`]}`}
        onClick={onClick}
        aria-label={`Play ${label} scene`}
      >
        {children}
      </button>
      <p className={styles.sceneCaption}>{caption}</p>
    </div>
  );
}

/** Click-sound visual indicator — a cyan pulse that fades quickly. */
function SoundPulse({ active }: { active: boolean }) {
  return (
    <div className={styles.soundIndicator}>
      <div className={`${styles.soundDot} ${active ? styles.soundDotActive : ""}`} />
      <span>click</span>
    </div>
  );
}

function Score({
  value,
  flash = false,
  scale = 1,
}: {
  value: number;
  flash?: boolean;
  scale?: number;
}) {
  return (
    <div
      className={`${styles.score} ${flash ? styles.scoreFlash : ""}`}
      style={{ transform: `scale(${scale})` }}
    >
      <span className={styles.scoreLabel}>SCORE</span>
      <span className={styles.scoreValue}>{Math.round(value)}</span>
    </div>
  );
}

// Basic tween-like animator running on rAF; resolves when complete.
function runTween(
  durationMs: number,
  easingName: Parameters<typeof getEased>[0],
  ease: Parameters<typeof getEased>[1],
  onUpdate: (t: number, v: number) => void,
): { cancel: () => void; promise: Promise<void> } {
  const fn = getEased(easingName, ease);
  let rafId = 0;
  let startTs = 0;
  let cancelled = false;
  const promise = new Promise<void>((resolve) => {
    const tick = (ts: number) => {
      if (cancelled) return;
      if (startTs === 0) startTs = ts;
      const t = Math.min(1, (ts - startTs) / durationMs);
      onUpdate(t, fn(t));
      if (t < 1) rafId = requestAnimationFrame(tick);
      else resolve();
    };
    rafId = requestAnimationFrame(tick);
  });
  return {
    promise,
    cancel: () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    },
  };
}

function wait(ms: number): { cancel: () => void; promise: Promise<void> } {
  let id: number | null = null;
  let cancelled = false;
  const promise = new Promise<void>((resolve) => {
    id = window.setTimeout(() => {
      if (!cancelled) resolve();
    }, ms);
  });
  return {
    promise,
    cancel: () => {
      cancelled = true;
      if (id != null) window.clearTimeout(id);
    },
  };
}

// ============================================================
// Scene A — bare
// ============================================================

const SceneA = forwardRef<Handle>((_, ref) => {
  const [collected, setCollected] = useState(false);
  const [score, setScore] = useState(0);

  const play = useCallback(() => {
    if (collected) return;
    setCollected(true);
    setScore(SCORE_GAIN);
  }, [collected]);

  const reset = useCallback(() => {
    setCollected(false);
    setScore(0);
  }, []);

  useImperativeHandle(ref, () => ({ play, reset }), [play, reset]);

  return (
    <SceneFrame
      label="A — Bare"
      mood="bare"
      caption="No effects. Feels broken."
      onClick={play}
    >
      <Score value={score} />
      {!collected && (
        <div className={styles.coinWrap}>
          <Coin />
        </div>
      )}
    </SceneFrame>
  );
});
SceneA.displayName = "SceneA";

// ============================================================
// Scene B — decent
// ============================================================

const SCENE_B_BURST: EmitterConfig = {
  amount: 10,
  lifetime: 0.5,
  oneShot: true,
  explosiveness: 1,
  preprocess: 0,
  material: {
    emissionShape: "point",
    direction: { x: 0, y: -1 },
    spread: 180,
    initialVelocity: { min: 80, max: 140 },
    gravity: { x: 0, y: 140 },
    damping: { min: 1.5, max: 2.5 },
    dampingAsFriction: true,
    angularVelocity: { min: -90, max: 90 },
    linearAccel: { min: 0, max: 0 },
    radialAccel: { min: 0, max: 0 },
    tangentialAccel: { min: 0, max: 0 },
    scale: { min: 4, max: 6 },
    scaleCurve: [1, 0.9, 0.6, 0.3, 0],
    alphaCurve: [0, 1, 1, 0.6, 0],
    colorRamp: [
      { offset: 0, color: "#fff2a6" },
      { offset: 0.5, color: "#fcd34d" },
      { offset: 1, color: "#b45309" },
    ],
    lifetime: 0.5,
    amountRatio: 1,
    interpToEnd: 0,
  },
};

const SceneB = forwardRef<Handle>((_, ref) => {
  const [coinScale, setCoinScale] = useState(1);
  const [coinOpacity, setCoinOpacity] = useState(1);
  const [score, setScore] = useState(0);
  const [collected, setCollected] = useState(false);
  const [soundActive, setSoundActive] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ParticleEngine | null>(null);
  const tweensRef = useRef<Array<{ cancel: () => void }>>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ParticleEngine(canvas, {
      emitter: SCENE_B_BURST,
      seed: 10,
      blendMode: "normal",
    });
    // Keep emitter quiet until triggered
    engine.emitter.reset();
    engine.start();
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const cancelAll = () => {
    for (const t of tweensRef.current) t.cancel();
    tweensRef.current = [];
  };

  const play = useCallback(() => {
    if (collected) return;
    setCollected(true);
    cancelAll();

    // Click sound indicator
    setSoundActive(true);
    const soundTimer = wait(250);
    tweensRef.current.push(soundTimer);
    soundTimer.promise.then(() => setSoundActive(false));

    // Coin: scale down with QUAD EASE_IN over 150ms
    const coinTween = runTween(150, "quad", "in", (t, v) => {
      setCoinScale(1 - v);
      setCoinOpacity(1 - v);
    });
    tweensRef.current.push(coinTween);

    // Score: 0 → 10 over 200ms linear-ish
    const scoreTween = runTween(200, "quad", "out", (_t, v) => {
      setScore(v * SCORE_GAIN);
    });
    tweensRef.current.push(scoreTween);

    // Particle burst at coin position
    engineRef.current?.restart();
  }, [collected]);

  const reset = useCallback(() => {
    cancelAll();
    setCoinScale(1);
    setCoinOpacity(1);
    setScore(0);
    setCollected(false);
    setSoundActive(false);
    engineRef.current?.emitter.reset();
  }, []);

  useImperativeHandle(ref, () => ({ play, reset }), [play, reset]);

  return (
    <SceneFrame
      label="B — Decent"
      mood="decent"
      caption="Tween + small poof + sound. Standard."
      onClick={play}
    >
      <Score value={score} />
      <div className={styles.coinWrap}>
        <Coin scale={coinScale} opacity={coinOpacity} />
      </div>
      <canvas
        ref={canvasRef}
        className={styles.particleCanvas}
        width={280}
        height={220}
      />
      <SoundPulse active={soundActive} />
    </SceneFrame>
  );
});
SceneB.displayName = "SceneB";

// ============================================================
// Scene C — fully juiced
// ============================================================

const SCENE_C_BURST: EmitterConfig = {
  amount: 36,
  lifetime: 0.9,
  oneShot: true,
  explosiveness: 1,
  preprocess: 0,
  material: {
    emissionShape: "point",
    direction: { x: 0, y: 0 },
    spread: 180,
    initialVelocity: { min: 140, max: 260 },
    gravity: { x: 0, y: 220 },
    damping: { min: 1.2, max: 2.4 },
    dampingAsFriction: true,
    angularVelocity: { min: -180, max: 180 },
    linearAccel: { min: 0, max: 0 },
    radialAccel: { min: 0, max: 0 },
    tangentialAccel: { min: 0, max: 0 },
    scale: { min: 5, max: 9 },
    scaleCurve: [1, 0.9, 0.6, 0.3, 0],
    alphaCurve: [0, 1, 1, 0.6, 0],
    colorRamp: [
      { offset: 0, color: "#ffffff" },
      { offset: 0.3, color: "#fcd34d" },
      { offset: 1, color: "#b45309" },
    ],
    lifetime: 0.9,
    amountRatio: 1,
    interpToEnd: 0,
  },
};

const SCENE_C_SPARKLE: EmitterConfig = {
  amount: 12,
  lifetime: 1.1,
  oneShot: true,
  explosiveness: 1,
  preprocess: 0,
  material: {
    emissionShape: "point",
    direction: { x: 0, y: -1 },
    spread: 180,
    initialVelocity: { min: 60, max: 130 },
    gravity: { x: 0, y: 60 },
    damping: { min: 0.6, max: 1.2 },
    dampingAsFriction: true,
    angularVelocity: { min: 0, max: 0 },
    linearAccel: { min: 0, max: 0 },
    radialAccel: { min: 0, max: 0 },
    tangentialAccel: { min: 0, max: 0 },
    scale: { min: 3, max: 5 },
    scaleCurve: [0.4, 1, 1, 0.6, 0],
    alphaCurve: [0, 1, 1, 0.6, 0],
    colorRamp: [
      { offset: 0, color: "#ffffff" },
      { offset: 0.35, color: "#22d3ee" },
      { offset: 0.7, color: "#e879f9" },
      { offset: 1, color: "#4c1d95" },
    ],
    lifetime: 1.1,
    amountRatio: 1,
    interpToEnd: 0,
  },
};

const SceneC = forwardRef<Handle>((_, ref) => {
  const [coinScale, setCoinScale] = useState(1);
  const [coinOpacity, setCoinOpacity] = useState(1);
  const [score, setScore] = useState(0);
  const [scoreScale, setScoreScale] = useState(1);
  const [scoreFlash, setScoreFlash] = useState(false);
  const [flashOpacity, setFlashOpacity] = useState(0);
  const [shakeOffset, setShakeOffset] = useState({ x: 0, y: 0 });
  const [soundActive, setSoundActive] = useState(false);
  const [collected, setCollected] = useState(false);

  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparkleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstEngineRef = useRef<ParticleEngine | null>(null);
  const sparkleEngineRef = useRef<ParticleEngine | null>(null);
  const tweensRef = useRef<Array<{ cancel: () => void }>>([]);

  useEffect(() => {
    const burstCanvas = burstCanvasRef.current;
    const sparkleCanvas = sparkleCanvasRef.current;
    if (!burstCanvas || !sparkleCanvas) return;

    const burst = new ParticleEngine(burstCanvas, {
      emitter: SCENE_C_BURST,
      seed: 11,
      blendMode: "normal",
    });
    burst.emitter.reset();
    burst.start();
    burstEngineRef.current = burst;

    const sparkle = new ParticleEngine(sparkleCanvas, {
      emitter: SCENE_C_SPARKLE,
      seed: 12,
      blendMode: "add",
    });
    sparkle.emitter.reset();
    sparkle.start();
    sparkleEngineRef.current = sparkle;

    return () => {
      burst.dispose();
      sparkle.dispose();
      burstEngineRef.current = null;
      sparkleEngineRef.current = null;
    };
  }, []);

  const cancelAll = () => {
    for (const t of tweensRef.current) t.cancel();
    tweensRef.current = [];
  };

  const play = useCallback(() => {
    if (collected) return;
    setCollected(true);
    cancelAll();

    // Click sound indicator
    setSoundActive(true);
    const soundWait = wait(300);
    tweensRef.current.push(soundWait);
    soundWait.promise.then(() => setSoundActive(false));

    // Coin: scale UP 1 → 1.2 (ELASTIC 80ms), then DOWN 1.2 → 0 (BACK 200ms)
    const coinUp = runTween(80, "elastic", "out", (_t, v) => {
      setCoinScale(1 + v * 0.2);
    });
    tweensRef.current.push(coinUp);
    coinUp.promise.then(() => {
      const coinDown = runTween(200, "back", "in", (t, v) => {
        setCoinScale(1.2 - v * 1.2);
        setCoinOpacity(1 - t);
      });
      tweensRef.current.push(coinDown);
    });

    // Brief hit-stop: delay the other effects by 40ms
    const hitstop = wait(40);
    tweensRef.current.push(hitstop);
    hitstop.promise.then(() => {
      // Particle bursts
      burstEngineRef.current?.restart();
      sparkleEngineRef.current?.restart();

      // Score tween 0 → 10 with ELASTIC over 400ms
      const scoreTween = runTween(400, "elastic", "out", (_t, v) => {
        setScore(v * SCORE_GAIN);
      });
      tweensRef.current.push(scoreTween);

      // Score scale pop
      const scorePopUp = runTween(120, "back", "out", (_t, v) => {
        setScoreScale(1 + v * 0.25);
      });
      tweensRef.current.push(scorePopUp);
      scorePopUp.promise.then(() => {
        const scorePopDown = runTween(260, "quad", "out", (_t, v) => {
          setScoreScale(1.25 - v * 0.25);
        });
        tweensRef.current.push(scorePopDown);
      });

      // Score flash white
      setScoreFlash(true);
      const flashWait = wait(140);
      tweensRef.current.push(flashWait);
      flashWait.promise.then(() => setScoreFlash(false));

      // Flash overlay white → transparent 150ms
      const flash = runTween(180, "quad", "out", (_t, v) => {
        setFlashOpacity(0.7 * (1 - v));
      });
      tweensRef.current.push(flash);

      // Screen shake: damped oscillation over ~420ms
      const shake = runTween(420, "linear", "in", (t) => {
        const trauma = 1 - t;
        const decay = trauma * trauma; // Quadratic decay feels heavier
        const mag = 10 * decay;
        setShakeOffset({
          x: (Math.random() - 0.5) * mag * 2,
          y: (Math.random() - 0.5) * mag * 2,
        });
      });
      tweensRef.current.push(shake);
      shake.promise.then(() => setShakeOffset({ x: 0, y: 0 }));
    });
  }, [collected]);

  const reset = useCallback(() => {
    cancelAll();
    setCoinScale(1);
    setCoinOpacity(1);
    setScore(0);
    setScoreScale(1);
    setScoreFlash(false);
    setFlashOpacity(0);
    setShakeOffset({ x: 0, y: 0 });
    setSoundActive(false);
    setCollected(false);
    burstEngineRef.current?.emitter.reset();
    sparkleEngineRef.current?.emitter.reset();
  }, []);

  useImperativeHandle(ref, () => ({ play, reset }), [play, reset]);

  return (
    <SceneFrame
      label="C — Fully juiced"
      mood="juicy"
      caption="Eight layers stacked across 500ms."
      onClick={play}
    >
      <div
        className={styles.shakeLayer}
        style={{
          transform: `translate(${shakeOffset.x.toFixed(1)}px, ${shakeOffset.y.toFixed(1)}px)`,
        }}
      >
        <Score value={score} flash={scoreFlash} scale={scoreScale} />
        <div className={styles.coinWrap}>
          <Coin scale={coinScale} opacity={coinOpacity} />
        </div>
        <canvas
          ref={burstCanvasRef}
          className={styles.particleCanvas}
          width={280}
          height={220}
        />
        <canvas
          ref={sparkleCanvasRef}
          className={`${styles.particleCanvas} ${styles.particleCanvasAdd}`}
          width={280}
          height={220}
        />
      </div>
      <div
        className={styles.flashOverlay}
        style={{ opacity: flashOpacity, pointerEvents: "none" }}
        aria-hidden
      />
      <SoundPulse active={soundActive} />
    </SceneFrame>
  );
});
SceneC.displayName = "SceneC";

// ============================================================
// Main
// ============================================================

export function JuiceRecipeComparison() {
  const aRef = useRef<Handle>(null);
  const bRef = useRef<Handle>(null);
  const cRef = useRef<Handle>(null);

  const [simultaneous, setSimultaneous] = useState(true);

  const reset = useCallback(() => {
    aRef.current?.reset();
    bRef.current?.reset();
    cRef.current?.reset();
  }, []);

  const playAll = useCallback(() => {
    reset();
    if (simultaneous) {
      window.setTimeout(() => {
        aRef.current?.play();
        bRef.current?.play();
        cRef.current?.play();
      }, 50);
    } else {
      window.setTimeout(() => aRef.current?.play(), 50);
      window.setTimeout(() => bRef.current?.play(), 900);
      window.setTimeout(() => cRef.current?.play(), 1800);
    }
  }, [reset, simultaneous]);

  return (
    <div className={styles.root}>
      <div className={styles.row}>
        <SceneA ref={aRef} />
        <SceneB ref={bRef} />
        <SceneC ref={cRef} />
      </div>
      <div className={styles.controls}>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={simultaneous}
            onChange={(e) => setSimultaneous(e.target.checked)}
          />
          <span>Play all three at once</span>
        </label>
        <div className={styles.buttonRow}>
          <button type="button" className={styles.secondaryBtn} onClick={reset}>
            RESET
          </button>
          <button type="button" className={styles.primaryBtn} onClick={playAll}>
            ▸ PLAY
          </button>
        </div>
      </div>
      <p className={styles.hint}>
        Click any scene to trigger it individually, or use PLAY to fire all three.
      </p>
    </div>
  );
}
