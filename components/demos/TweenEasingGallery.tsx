"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  EASES,
  TRANSITIONS,
  getEased,
  type EaseDirection,
  type TransitionName,
} from "@/lib/easing";
import styles from "./TweenEasingGallery.module.css";

const DURATION_MS = 1500;

// SVG coordinate mapping (120x120 viewBox):
//   x: time 0→1 maps to 10→110
//   y: value 0 at y=90, value 1 at y=30
//   leaves 30 units of headroom above 1 and below 0 so ELASTIC/BACK/SPRING
//   overshoot remains visible without clipping.
const X_START = 10;
const X_END = 110;
const Y_ZERO = 90;
const Y_ONE = 30;
const Y_SCALE = Y_ZERO - Y_ONE;
const CURVE_SAMPLES = 120;

function valueToY(v: number): number {
  return Y_ZERO - v * Y_SCALE;
}

function clampY(y: number): number {
  return Math.max(2, Math.min(118, y));
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function TweenEasingGallery() {
  const [trans, setTrans] = useState<TransitionName>("elastic");
  const [ease, setEase] = useState<EaseDirection>("out");
  const [progress, setProgress] = useState(1);
  const [status, setStatus] = useState<"idle" | "playing" | "done">("done");

  const trackRef = useRef<HTMLDivElement | null>(null);
  const ballRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<SVGCircleElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const reducedMotion = usePrefersReducedMotion();

  const easedFn = useMemo(() => getEased(trans, ease), [trans, ease]);

  const curvePath = useMemo(() => {
    let d = "";
    for (let i = 0; i <= CURVE_SAMPLES; i++) {
      const t = i / CURVE_SAMPLES;
      const v = easedFn(t);
      const x = X_START + t * (X_END - X_START);
      const y = clampY(valueToY(v));
      d += i === 0 ? `M${x.toFixed(1)},${y.toFixed(1)}` : ` L${x.toFixed(1)},${y.toFixed(1)}`;
    }
    return d;
  }, [easedFn]);

  const stop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startRef.current = null;
  }, []);

  const tick = useCallback(
    (ts: number) => {
      if (startRef.current == null) startRef.current = ts;
      const elapsed = ts - startRef.current;
      const t = Math.min(elapsed / DURATION_MS, 1);
      const v = easedFn(t);

      // Ball: pixel-positioned along the track. Reading clientWidth each
      // frame keeps us correct if the track resizes mid-animation.
      const track = trackRef.current;
      const ball = ballRef.current;
      if (track && ball) {
        const w = track.clientWidth;
        const pad = 24;
        const travel = Math.max(0, w - pad * 2);
        const x = pad + v * travel;
        ball.style.left = `${x}px`;
      }

      // Curve dot: SVG coordinates.
      const dot = dotRef.current;
      if (dot) {
        const cx = X_START + t * (X_END - X_START);
        const cy = clampY(valueToY(v));
        dot.setAttribute("cx", cx.toFixed(1));
        dot.setAttribute("cy", cy.toFixed(1));
      }

      setProgress(t);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        startRef.current = null;
        setStatus("done");
      }
    },
    [easedFn],
  );

  const play = useCallback(() => {
    stop();
    setStatus("playing");
    setProgress(0);

    if (reducedMotion) {
      // Snap to end so readers with reduced-motion preferences still see
      // what the combination resolves to.
      const v = easedFn(1);
      const ball = ballRef.current;
      const track = trackRef.current;
      if (ball && track) {
        const w = track.clientWidth;
        const pad = 24;
        ball.style.left = `${pad + v * (w - pad * 2)}px`;
      }
      const dot = dotRef.current;
      if (dot) {
        dot.setAttribute("cx", String(X_END));
        dot.setAttribute("cy", String(clampY(valueToY(v))));
      }
      setProgress(1);
      setStatus("done");
      return;
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [easedFn, reducedMotion, stop, tick]);

  // Auto-play a beat after mount, and whenever the selection changes.
  useEffect(() => {
    const id = window.setTimeout(() => play(), 120);
    return () => {
      window.clearTimeout(id);
      stop();
    };
  }, [play, stop]);

  // Pause when the demo scrolls off screen (never start new rAF loops while
  // invisible; finish a loop in-flight if it's almost done).
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting && rafRef.current != null) {
            stop();
            setStatus("done");
          }
        }
      },
      { threshold: 0 },
    );
    obs.observe(container);
    return () => obs.disconnect();
  }, [stop]);

  const label = `TRANS_${trans.toUpperCase()} · EASE_${ease.toUpperCase()}`;

  return (
    <div className={styles.root} ref={containerRef}>
      <div className={styles.stage}>
        <div className={styles.curveBox}>
          <svg viewBox="0 0 120 120" preserveAspectRatio="none" aria-hidden>
            <line className={styles.gridMid} x1="10" y1="60" x2="110" y2="60" />
            <line className={styles.refZero} x1="10" y1="90" x2="110" y2="90" />
            <line className={styles.refOne} x1="10" y1="30" x2="110" y2="30" />
            <line className={styles.axis} x1="10" y1="8" x2="10" y2="112" />
            <path className={styles.curvePath} d={curvePath} />
            <circle
              ref={dotRef}
              className={styles.curveDot}
              cx={X_START}
              cy={Y_ZERO}
              r={3}
            />
            <text x="7" y="32" className={styles.valLabel} textAnchor="end">
              1
            </text>
            <text x="7" y="92" className={styles.valLabel} textAnchor="end">
              0
            </text>
          </svg>
        </div>

        <div className={styles.trackWrap}>
          <div ref={trackRef} className={styles.track}>
            <div className={styles.trackLine} />
            <div className={styles.trackStart} />
            <div className={styles.trackEnd} />
            <div ref={ballRef} className={styles.trackBall} style={{ left: 24 }} />
          </div>
          <div className={styles.readout}>
            <span>
              Progress: <span className={styles.state}>{Math.round(progress * 100)}%</span>
            </span>
            <button
              type="button"
              className={styles.playBtn}
              onClick={play}
              aria-label={
                status === "playing" ? "Playing" : progress >= 1 ? "Replay" : "Play"
              }
            >
              {status === "playing" ? (
                <svg width="8" height="8" viewBox="0 0 10 10" fill="currentColor" aria-hidden>
                  <rect x="2" y="1" width="2.5" height="8" />
                  <rect x="5.5" y="1" width="2.5" height="8" />
                </svg>
              ) : (
                <svg width="8" height="8" viewBox="0 0 10 10" fill="currentColor" aria-hidden>
                  <polygon points="1,0 9,5 1,10" />
                </svg>
              )}
              {status === "playing" ? "Playing" : progress >= 1 ? "Replay" : "Play"}
            </button>
          </div>
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.sectionTitle}>Transition</div>
        <div className={styles.transGrid} role="radiogroup" aria-label="Transition">
          {TRANSITIONS.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={t === trans}
              className={`${styles.easeBtn} ${t === trans ? styles.easeBtnActive : ""}`}
              onClick={() => setTrans(t)}
            >
              {t.toUpperCase()}
            </button>
          ))}
        </div>

        <div className={styles.sectionTitle}>Ease</div>
        <div className={styles.easeGrid} role="radiogroup" aria-label="Ease direction">
          {EASES.map((e) => (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={e === ease}
              className={`${styles.easeBtn} ${e === ease ? styles.easeBtnActive : ""}`}
              onClick={() => setEase(e)}
            >
              EASE_{e.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.foot}>
        <span>Click any transition or ease to preview</span>
        <span className={styles.current}>{label}</span>
      </div>
    </div>
  );
}
