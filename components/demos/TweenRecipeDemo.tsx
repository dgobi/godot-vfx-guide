"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { getEased } from "@/lib/easing";
import styles from "./TweenRecipeDemo.module.css";

export type TweenRecipe =
  | "pop-in"
  | "snap"
  | "fade"
  | "counter"
  | "shake"
  | "button-press"
  | "error-shake"
  | "wiggle";

/**
 * Small inline demo beside each recipe on /guide/tweens/recipes. Each recipe
 * has its own visual — card, dot, counter, button — but they share the same
 * shell: replay button, IntersectionObserver auto-play on enter, pause under
 * prefers-reduced-motion, shared easing module.
 */
export function TweenRecipeDemo({ recipe }: { recipe: TweenRecipe }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [runId, setRunId] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Auto-play on intersection (once per recipe; user can replay).
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setRunId((r) => r + 1);
            obs.disconnect();
            return;
          }
        }
      },
      { threshold: 0.35 },
    );
    obs.observe(root);
    return () => obs.disconnect();
  }, []);

  const replay = useCallback(() => setRunId((r) => r + 1), []);

  const info = RECIPE_INFO[recipe];

  return (
    <div ref={rootRef} className={styles.root}>
      <div className={styles.label}>{info.label}</div>
      <div className={styles.stage}>
        <RecipeStage key={runId} recipe={recipe} reduced={reduced} />
      </div>
      <button
        type="button"
        className={styles.replayBtn}
        onClick={replay}
        aria-label="Replay"
      >
        ↻
      </button>
    </div>
  );
}

const RECIPE_INFO: Record<TweenRecipe, { label: string }> = {
  "pop-in": { label: "TRANS_ELASTIC · EASE_OUT" },
  snap: { label: "TRANS_BACK · EASE_OUT" },
  fade: { label: "TRANS_QUAD · EASE_OUT" },
  counter: { label: "tween_method · TRANS_QUART" },
  shake: { label: "decaying random offset" },
  "button-press": { label: "chained compress → overshoot → settle" },
  "error-shake": { label: "horizontal wobble · chained" },
  wiggle: { label: "rotation · set_loops()" },
};

// ============================================================
// rAF tween helper — one-shot animator resolving at t=1
// ============================================================

type Driver = {
  cancel: () => void;
};

function tween(
  duration: number,
  easingName: Parameters<typeof getEased>[0],
  ease: Parameters<typeof getEased>[1],
  onUpdate: (t: number, v: number) => void,
  onDone?: () => void,
): Driver {
  const fn = getEased(easingName, ease);
  let raf = 0;
  let start = 0;
  let cancelled = false;

  const tick = (ts: number) => {
    if (cancelled) return;
    if (start === 0) start = ts;
    const t = Math.min(1, (ts - start) / duration);
    onUpdate(t, fn(t));
    if (t < 1) raf = requestAnimationFrame(tick);
    else if (onDone) onDone();
  };
  raf = requestAnimationFrame(tick);

  return {
    cancel: () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    },
  };
}

// ============================================================
// Per-recipe stage components
// Keyed on runId in the parent so they remount + re-run on replay.
// ============================================================

function RecipeStage({ recipe, reduced }: { recipe: TweenRecipe; reduced: boolean }) {
  switch (recipe) {
    case "pop-in":
      return <PopInStage reduced={reduced} />;
    case "snap":
      return <SnapStage reduced={reduced} />;
    case "fade":
      return <FadeStage reduced={reduced} />;
    case "counter":
      return <CounterStage reduced={reduced} />;
    case "shake":
      return <ShakeStage reduced={reduced} />;
    case "button-press":
      return <ButtonPressStage reduced={reduced} />;
    case "error-shake":
      return <ErrorShakeStage reduced={reduced} />;
    case "wiggle":
      return <WiggleStage reduced={reduced} />;
  }
}

function PopInStage({ reduced }: { reduced: boolean }) {
  const [scale, setScale] = useState(0);
  const [alpha, setAlpha] = useState(0);
  useEffect(() => {
    if (reduced) {
      setScale(1);
      setAlpha(1);
      return;
    }
    const d1 = tween(600, "elastic", "out", (_t, v) => setScale(v));
    const d2 = tween(220, "quad", "out", (_t, v) => setAlpha(v));
    return () => {
      d1.cancel();
      d2.cancel();
    };
  }, [reduced]);
  return (
    <div
      className={styles.card}
      style={{ transform: `scale(${scale.toFixed(3)})`, opacity: alpha }}
    >
      <span className={styles.cardLabel}>New!</span>
    </div>
  );
}

function SnapStage({ reduced }: { reduced: boolean }) {
  const [x, setX] = useState(0);
  useEffect(() => {
    if (reduced) {
      setX(1);
      return;
    }
    const d = tween(500, "back", "out", (_t, v) => setX(v));
    return () => d.cancel();
  }, [reduced]);
  return (
    <div className={styles.track}>
      <span className={styles.trackStart} />
      <span
        className={styles.trackBall}
        style={{ left: `calc(${(x * 100).toFixed(2)}% - ${(x * 14).toFixed(2)}px)` }}
      />
      <span className={styles.trackEnd} />
    </div>
  );
}

function FadeStage({ reduced }: { reduced: boolean }) {
  const [alpha, setAlpha] = useState(0);
  useEffect(() => {
    if (reduced) {
      setAlpha(1);
      return;
    }
    const d = tween(320, "quad", "out", (_t, v) => setAlpha(v));
    return () => d.cancel();
  }, [reduced]);
  return (
    <div className={styles.fadeBox} style={{ opacity: alpha }}>
      <span className={styles.fadeText}>Fading in…</span>
    </div>
  );
}

function CounterStage({ reduced }: { reduced: boolean }) {
  const [value, setValue] = useState(0);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (reduced) {
      setValue(1000);
      return;
    }
    setFlash(true);
    const d = tween(900, "quart", "out", (t, v) => {
      setValue(v * 1000);
      if (t > 0.25) setFlash(false);
    });
    return () => d.cancel();
  }, [reduced]);
  return (
    <div className={styles.counter}>
      <span className={styles.counterLabel}>SCORE</span>
      <span className={`${styles.counterValue} ${flash ? styles.counterFlash : ""}`}>
        {Math.round(value)}
      </span>
    </div>
  );
}

function ShakeStage({ reduced }: { reduced: boolean }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  useEffect(() => {
    if (reduced) return;
    const d = tween(550, "linear", "in", (t) => {
      const trauma = 1 - t;
      const mag = 10 * trauma * trauma;
      setOffset({
        x: (Math.random() - 0.5) * mag * 2,
        y: (Math.random() - 0.5) * mag * 2,
      });
    });
    return () => d.cancel();
  }, [reduced]);
  return (
    <div
      className={styles.shakeBox}
      style={{
        transform: `translate(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px)`,
      }}
    >
      <span className={styles.shakeText}>HIT!</span>
    </div>
  );
}

function ButtonPressStage({ reduced }: { reduced: boolean }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    if (reduced) return;
    // Chain: compress 1→0.92 (50ms), overshoot 0.92→1.05 (100ms), settle 1.05→1 (150ms)
    const d1 = tween(50, "quad", "out", (_t, v) => setScale(1 - v * 0.08), () => {
      const d2 = tween(100, "back", "out", (_t, v) => setScale(0.92 + v * 0.13), () => {
        tween(150, "quad", "in_out", (_t, v) => setScale(1.05 - v * 0.05));
      });
      (d1 as unknown as { chain?: Driver }).chain = d2;
    });
    return () => d1.cancel();
  }, [reduced]);
  return (
    <div className={styles.buttonStage}>
      <div
        className={styles.uiButton}
        style={{ transform: `scale(${scale.toFixed(3)})` }}
      >
        <span>COLLECT</span>
      </div>
    </div>
  );
}

function ErrorShakeStage({ reduced }: { reduced: boolean }) {
  const [x, setX] = useState(0);
  useEffect(() => {
    if (reduced) return;
    // Four crisp horizontal beats of alternating direction, decaying.
    const steps = [10, -8, 6, -4, 2, 0];
    let cancel: Driver | null = null;
    let stepIdx = 0;
    const runStep = () => {
      if (stepIdx >= steps.length - 1) return;
      const from = steps[stepIdx];
      const to = steps[stepIdx + 1];
      stepIdx++;
      cancel = tween(90, "quad", "in_out", (_t, v) => setX(from + (to - from) * v), runStep);
    };
    runStep();
    return () => cancel?.cancel();
  }, [reduced]);
  return (
    <div className={styles.errorStage}>
      <div className={styles.errorField} style={{ transform: `translateX(${x.toFixed(2)}px)` }}>
        <span className={styles.errorLabel}>Invalid input</span>
      </div>
    </div>
  );
}

function WiggleStage({ reduced }: { reduced: boolean }) {
  const [angle, setAngle] = useState(0);
  useEffect(() => {
    if (reduced) return;
    // Loops forever — two back-and-forth beats with SINE
    let raf = 0;
    let start = 0;
    const PERIOD = 2400;
    const tick = (ts: number) => {
      if (start === 0) start = ts;
      const t = ((ts - start) % PERIOD) / PERIOD;
      // Sine wave in [-1, 1], scaled to ±5 degrees
      setAngle(Math.sin(t * Math.PI * 2) * 5);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);
  return (
    <div className={styles.wiggleStage}>
      <div className={styles.wiggleIcon} style={{ transform: `rotate(${angle.toFixed(2)}deg)` }}>
        <span aria-hidden>✦</span>
      </div>
      <span className={styles.wiggleHint}>&quot;click me&quot;</span>
    </div>
  );
}
