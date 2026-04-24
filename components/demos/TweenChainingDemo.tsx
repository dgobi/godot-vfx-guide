"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getEased } from "@/lib/easing";
import styles from "./TweenChainingDemo.module.css";

type Target = {
  x: number;
  y: number;
  scale: number;
  hue: number;
};

/**
 * Operation primitives. Each has a start time, duration, an optional
 * parallel flag (renders on track 2), and an apply() that mutates the
 * target for the given local t ∈ [0, 1].
 */
type Op =
  | { kind: "property"; label: string; start: number; duration: number; parallel?: boolean; apply: (target: Target, t: number) => void }
  | { kind: "interval"; label: string; start: number; duration: number; parallel?: boolean }
  | { kind: "callback"; label: string; start: number; parallel?: boolean; fire: (target: Target) => void };

type Preset = {
  id: string;
  label: string;
  description: string;
  totalDuration: number;
  build: () => Op[];
};

const PRESETS: Preset[] = [
  {
    id: "sequential",
    label: "Sequential",
    description: "tween_property × 3, each waiting for the previous to finish.",
    totalDuration: 1.8,
    build: () => [
      {
        kind: "property",
        label: "tween_property  x → 180",
        start: 0,
        duration: 0.5,
        apply: (t, tt) => {
          const eased = getEased("quad", "out")(tt);
          t.x = 20 + eased * (180 - 20);
        },
      },
      {
        kind: "property",
        label: "tween_property  scale → 1.4",
        start: 0.5,
        duration: 0.4,
        apply: (t, tt) => {
          const eased = getEased("back", "out")(tt);
          t.scale = 1 + eased * 0.4;
        },
      },
      {
        kind: "property",
        label: "tween_property  y → 40",
        start: 0.9,
        duration: 0.5,
        apply: (t, tt) => {
          const eased = getEased("cubic", "in_out")(tt);
          t.y = 110 - eased * 70;
        },
      },
      {
        kind: "callback",
        label: "tween_callback  on_finish()",
        start: 1.4,
        fire: (target) => {
          target.hue = 180;
        },
      },
    ],
  },
  {
    id: "parallel",
    label: "Parallel",
    description: "tween_parallel() sends x, scale, and hue on the same clock.",
    totalDuration: 1.2,
    build: () => [
      {
        kind: "property",
        label: "tween_property  x → 180",
        start: 0,
        duration: 0.8,
        apply: (t, tt) => {
          const eased = getEased("quad", "out")(tt);
          t.x = 20 + eased * (180 - 20);
        },
      },
      {
        kind: "property",
        label: "tween_parallel()  scale → 1.4",
        start: 0,
        duration: 0.8,
        parallel: true,
        apply: (t, tt) => {
          const eased = getEased("back", "out")(tt);
          t.scale = 1 + eased * 0.4;
        },
      },
      {
        kind: "property",
        label: "tween_parallel()  hue → 300",
        start: 0,
        duration: 0.8,
        parallel: true,
        apply: (t, tt) => {
          t.hue = 180 + tt * 120;
        },
      },
      {
        kind: "callback",
        label: "tween_callback  on_finish()",
        start: 0.8,
        fire: (target) => {
          target.hue = 0;
        },
      },
    ],
  },
  {
    id: "mixed",
    label: "Mixed",
    description: "Sequential travel, parallel flash in the middle, interval wait, finish.",
    totalDuration: 2.1,
    build: () => [
      {
        kind: "property",
        label: "tween_property  x → 180",
        start: 0,
        duration: 0.5,
        apply: (t, tt) => {
          t.x = 20 + getEased("quad", "out")(tt) * (180 - 20);
        },
      },
      {
        kind: "property",
        label: "tween_parallel()  scale → 1.5",
        start: 0.15,
        duration: 0.25,
        parallel: true,
        apply: (t, tt) => {
          const peak = tt < 0.5 ? tt * 2 : 1 - (tt - 0.5) * 2;
          t.scale = 1 + peak * 0.5;
        },
      },
      {
        kind: "interval",
        label: "tween_interval  0.3s",
        start: 0.5,
        duration: 0.3,
      },
      {
        kind: "property",
        label: "tween_property  y → 40, scale → 0",
        start: 0.8,
        duration: 0.5,
        apply: (t, tt) => {
          t.y = 110 - getEased("cubic", "in_out")(tt) * 70;
          t.scale = 1 - getEased("quad", "in")(tt);
        },
      },
      {
        kind: "callback",
        label: "tween_callback  spawn_sparkle()",
        start: 1.3,
        fire: (target) => {
          target.hue = 280;
        },
      },
      {
        kind: "property",
        label: "tween_property  y → 110, scale → 1",
        start: 1.3,
        duration: 0.6,
        apply: (t, tt) => {
          t.y = 40 + getEased("sine", "out")(tt) * 70;
          t.scale = getEased("back", "out")(tt);
        },
      },
    ],
  },
];

export function TweenChainingDemo() {
  const [presetId, setPresetId] = useState("sequential");
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [target, setTarget] = useState<Target>({
    x: 20,
    y: 110,
    scale: 1,
    hue: 180,
  });

  const preset = useMemo(() => PRESETS.find((p) => p.id === presetId)!, [presetId]);
  const ops = useMemo(() => preset.build(), [preset]);

  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const firedCallbacksRef = useRef<Set<number>>(new Set());

  const applyAt = useCallback(
    (localTime: number): Target => {
      const t: Target = { x: 20, y: 110, scale: 1, hue: 180 };
      for (let i = 0; i < ops.length; i++) {
        const op = ops[i];
        if (op.kind === "callback") {
          if (localTime >= op.start && !firedCallbacksRef.current.has(i)) {
            firedCallbacksRef.current.add(i);
            op.fire(t);
          } else if (firedCallbacksRef.current.has(i)) {
            op.fire(t);
          }
          continue;
        }
        if (op.kind === "interval") continue;
        const opEnd = op.start + op.duration;
        if (localTime < op.start) continue;
        const localT = Math.min(1, (localTime - op.start) / op.duration);
        op.apply(t, localT);
      }
      return t;
    },
    [ops],
  );

  const tick = useCallback(
    (ts: number) => {
      if (startRef.current == null) startRef.current = ts;
      const elapsed = (ts - startRef.current) / 1000;
      const clamped = Math.min(elapsed, preset.totalDuration);
      setTime(clamped);
      setTarget(applyAt(clamped));
      if (clamped < preset.totalDuration) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setPlaying(false);
        rafRef.current = null;
      }
    },
    [applyAt, preset.totalDuration],
  );

  const play = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    firedCallbacksRef.current.clear();
    startRef.current = null;
    setPlaying(true);
    setTime(0);
    setTarget({ x: 20, y: 110, scale: 1, hue: 180 });
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => {
    // Auto-play on preset change.
    play();
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [presetId, play]);

  const scrubPct = Math.min(100, (time / preset.totalDuration) * 100);

  return (
    <div className={styles.root}>
      <div className={styles.presetRow}>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`${styles.presetBtn} ${p.id === presetId ? styles.presetBtnActive : ""}`}
            onClick={() => setPresetId(p.id)}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          className={styles.playBtn}
          onClick={play}
          aria-label={playing ? "Playing" : "Replay"}
        >
          {playing ? "● PLAYING" : "▶ REPLAY"}
        </button>
      </div>

      <p className={styles.caption}>{preset.description}</p>

      <div className={styles.stage}>
        <svg viewBox="0 0 220 150" className={styles.stageSvg} aria-hidden>
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="rgba(255,255,255,0.035)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="220" height="150" fill="url(#grid)" />
          <circle
            cx={target.x}
            cy={target.y}
            r={10 * target.scale}
            fill={`hsl(${target.hue}, 85%, 62%)`}
            filter={`drop-shadow(0 0 ${8 * target.scale}px hsla(${target.hue}, 85%, 62%, 0.6))`}
          />
        </svg>
      </div>

      <div className={styles.timeline}>
        <div className={styles.ruler}>
          <span>0.0s</span>
          <span className={styles.rulerMid}>{(preset.totalDuration / 2).toFixed(1)}s</span>
          <span>{preset.totalDuration.toFixed(1)}s</span>
        </div>

        <div className={styles.tracks}>
          <TimelineTrack
            ops={ops.filter((o) => !o.parallel)}
            totalDuration={preset.totalDuration}
            accent="cyan"
            label="Track 1"
          />
          <TimelineTrack
            ops={ops.filter((o) => o.parallel)}
            totalDuration={preset.totalDuration}
            accent="magenta"
            label="Track 2"
          />
          <div
            className={styles.playhead}
            style={{ left: `${scrubPct}%` }}
            aria-hidden
          />
        </div>
      </div>
    </div>
  );
}

function TimelineTrack({
  ops,
  totalDuration,
  accent,
  label,
}: {
  ops: Op[];
  totalDuration: number;
  accent: "cyan" | "magenta";
  label: string;
}) {
  return (
    <div className={styles.track}>
      <span className={styles.trackLabel}>{label}</span>
      <div className={styles.trackBar}>
        {ops.map((op, i) => {
          const leftPct = (op.start / totalDuration) * 100;
          const duration = "duration" in op ? op.duration : 0;
          const widthPct = Math.max(2, (duration / totalDuration) * 100);
          const klass =
            op.kind === "interval"
              ? styles.opInterval
              : op.kind === "callback"
                ? styles.opCallback
                : accent === "cyan"
                  ? styles.opCyan
                  : styles.opMagenta;
          return (
            <div
              key={i}
              className={`${styles.op} ${klass}`}
              style={{
                left: `${leftPct}%`,
                width: `${widthPct}%`,
              }}
              title={op.label}
            >
              <span className={styles.opLabel}>{op.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
