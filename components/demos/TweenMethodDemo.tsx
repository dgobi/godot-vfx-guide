"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  getEased,
  type EaseDirection,
  type TransitionName,
} from "@/lib/easing";
import styles from "./TweenMethodDemo.module.css";

const TRANS_CHOICES: TransitionName[] = ["linear", "quad", "cubic", "back", "elastic", "bounce"];
const EASE_CHOICES: EaseDirection[] = ["in", "out", "in_out"];

export function TweenMethodDemo() {
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(9999);
  const [duration, setDuration] = useState(1.4);
  const [trans, setTrans] = useState<TransitionName>("quad");
  const [ease, setEase] = useState<EaseDirection>("out");
  const [displayed, setDisplayed] = useState(start);
  const [playing, setPlaying] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTsRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startTsRef.current = null;
  }, []);

  const play = useCallback(() => {
    stop();
    setPlaying(true);
    setDisplayed(start);
    const easing = getEased(trans, ease);
    const durationMs = duration * 1000;

    const tick = (ts: number) => {
      if (startTsRef.current == null) startTsRef.current = ts;
      const elapsed = ts - startTsRef.current;
      const t = Math.min(1, elapsed / durationMs);
      const v = easing(t);
      const current = start + v * (end - start);
      setDisplayed(current);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setPlaying(false);
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [duration, ease, end, start, stop, trans]);

  useEffect(() => {
    const id = window.setTimeout(play, 100);
    return () => {
      window.clearTimeout(id);
      stop();
    };
  }, [play, stop]);

  return (
    <div className={styles.root}>
      <div className={styles.readout}>
        <div className={styles.number} aria-live="polite">
          {Math.round(displayed).toLocaleString()}
        </div>
        <div className={styles.sub}>
          <span className={styles.subLabel}>callback</span>
          <code className={styles.code}>
            set_score(<span className={styles.val}>{displayed.toFixed(1)}</span>)
          </code>
        </div>
      </div>

      <div className={styles.controls}>
        <Slider
          label="start"
          min={0}
          max={9999}
          step={1}
          value={start}
          onChange={setStart}
        />
        <Slider
          label="end"
          min={0}
          max={99999}
          step={1}
          value={end}
          onChange={setEnd}
        />
        <Slider
          label="duration (s)"
          min={0.1}
          max={4}
          step={0.1}
          value={duration}
          onChange={setDuration}
          format={(v) => v.toFixed(1)}
        />
      </div>

      <div className={styles.pickers}>
        <div className={styles.pickerGroup}>
          <div className={styles.pickerLabel}>trans</div>
          <div className={styles.pickerRow}>
            {TRANS_CHOICES.map((t) => (
              <button
                key={t}
                type="button"
                className={`${styles.pill} ${t === trans ? styles.pillActive : ""}`}
                onClick={() => setTrans(t)}
              >
                {t.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.pickerGroup}>
          <div className={styles.pickerLabel}>ease</div>
          <div className={styles.pickerRow}>
            {EASE_CHOICES.map((e) => (
              <button
                key={e}
                type="button"
                className={`${styles.pill} ${e === ease ? styles.pillActive : ""}`}
                onClick={() => setEase(e)}
              >
                EASE_{e.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.footer}>
        <div className={styles.foot}>
          <span className={styles.footLabel}>currently calling</span>{" "}
          <code>
            tween.tween_method(set_score, {start}, {end}, {duration.toFixed(1)})
          </code>
        </div>
        <button
          type="button"
          className={styles.playBtn}
          onClick={play}
          aria-label={playing ? "Playing" : "Replay"}
        >
          {playing ? "● PLAYING" : "▶ REPLAY"}
        </button>
      </div>
    </div>
  );
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange,
  format,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <label className={styles.slider}>
      <div className={styles.sliderHead}>
        <span className={styles.sliderLabel}>{label}</span>
        <span className={styles.sliderValue}>
          {format ? format(value) : value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={styles.sliderInput}
      />
    </label>
  );
}
