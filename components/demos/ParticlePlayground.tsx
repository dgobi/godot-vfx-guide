"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ParticleEngine, toGDScript } from "@/lib/particle-engine";
import type {
  BlendMode,
  ColorStop,
  EmissionShape,
  EmitterConfig,
  ProcessMaterial,
} from "@/lib/particle-engine/types";
import styles from "./ParticlePlayground.module.css";

// ============================================================
// Curve and ramp presets — full-editor versions are in
// LifetimeCurveEditor (a separate demo).
// ============================================================

const SCALE_CURVES: Record<string, number[]> = {
  constant: [1, 1, 1, 1, 1],
  "fade-out": [1, 0.9, 0.7, 0.4, 0],
  "ramp-in-out": [0, 0.7, 1, 0.7, 0],
  peak: [0.2, 0.8, 1, 0.6, 0],
  grow: [0, 0.3, 0.6, 0.8, 1],
};

const ALPHA_CURVES: Record<string, number[]> = {
  constant: [1, 1, 1, 1, 1],
  "ramp-in-out": [0, 1, 1, 0.6, 0],
  "fade-out": [1, 0.9, 0.7, 0.3, 0],
  "hard-fade": [1, 1, 1, 1, 0],
  "fade-in": [0, 0.5, 0.8, 0.9, 1],
};

const COLOR_RAMPS: Record<string, ColorStop[]> = {
  "cyan-magenta": [
    { offset: 0, color: "#22d3ee" },
    { offset: 1, color: "#e879f9" },
  ],
  flame: [
    { offset: 0, color: "#fff2a6" },
    { offset: 0.4, color: "#ff8800" },
    { offset: 1, color: "#2a0000" },
  ],
  sparks: [
    { offset: 0, color: "#ffffff" },
    { offset: 0.3, color: "#fcd34d" },
    { offset: 1, color: "#ff4400" },
  ],
  smoke: [
    { offset: 0, color: "#c0c0c5" },
    { offset: 1, color: "#2a2a34" },
  ],
  magic: [
    { offset: 0, color: "#bef264" },
    { offset: 0.5, color: "#e879f9" },
    { offset: 1, color: "#22d3ee" },
  ],
};

// ============================================================
// State shape
// ============================================================

type PlaygroundState = {
  // Emission
  shape: EmissionShape;
  sphereRadius: number;
  boxX: number;
  boxY: number;
  ringInner: number;
  ringOuter: number;

  // Direction + velocity
  directionAngle: number; // degrees, -90 = up in screen space
  spread: number; // degrees
  vMin: number;
  vMax: number;

  // Dynamics
  gravityY: number;
  dampingMin: number;
  dampingMax: number;
  dampingAsFriction: boolean;
  angularMin: number;
  angularMax: number;
  linearAccel: number;
  radialAccel: number;
  tangentialAccel: number;

  // Appearance
  scaleMin: number;
  scaleMax: number;
  scaleCurve: keyof typeof SCALE_CURVES;
  alphaCurve: keyof typeof ALPHA_CURVES;
  colorRamp: keyof typeof COLOR_RAMPS;
  blendMode: BlendMode;

  // Lifetime
  amount: number;
  lifetime: number;
  oneShot: boolean;
  explosiveness: number;
  amountRatio: number;
  interpToEnd: number;
};

const DEFAULTS: PlaygroundState = {
  shape: "sphere",
  sphereRadius: 8,
  boxX: 20,
  boxY: 20,
  ringInner: 20,
  ringOuter: 40,

  directionAngle: -90,
  spread: 30,
  vMin: 80,
  vMax: 160,

  gravityY: 80,
  dampingMin: 0.2,
  dampingMax: 0.6,
  dampingAsFriction: true,
  angularMin: 0,
  angularMax: 0,
  linearAccel: 0,
  radialAccel: 0,
  tangentialAccel: 0,

  scaleMin: 6,
  scaleMax: 12,
  scaleCurve: "fade-out",
  alphaCurve: "ramp-in-out",
  colorRamp: "cyan-magenta",
  blendMode: "add",

  amount: 380,
  lifetime: 1.3,
  oneShot: false,
  explosiveness: 0,
  amountRatio: 1,
  interpToEnd: 0,
};

function buildMaterial(s: PlaygroundState): ProcessMaterial {
  const rad = (s.directionAngle * Math.PI) / 180;
  return {
    emissionShape: s.shape,
    emissionSphereRadius: s.sphereRadius,
    emissionBoxExtents: { x: s.boxX, y: s.boxY },
    emissionRingRadius: { inner: s.ringInner, outer: s.ringOuter },
    direction: { x: Math.cos(rad), y: Math.sin(rad) },
    spread: s.spread,
    initialVelocity: { min: s.vMin, max: s.vMax },
    gravity: { x: 0, y: s.gravityY },
    damping: { min: s.dampingMin, max: s.dampingMax },
    dampingAsFriction: s.dampingAsFriction,
    angularVelocity: { min: s.angularMin, max: s.angularMax },
    linearAccel: { min: s.linearAccel, max: s.linearAccel },
    radialAccel: { min: s.radialAccel, max: s.radialAccel },
    tangentialAccel: { min: s.tangentialAccel, max: s.tangentialAccel },
    scale: { min: s.scaleMin, max: s.scaleMax },
    scaleCurve: SCALE_CURVES[s.scaleCurve],
    alphaCurve: ALPHA_CURVES[s.alphaCurve],
    colorRamp: COLOR_RAMPS[s.colorRamp],
    lifetime: s.lifetime,
    amountRatio: s.amountRatio,
    interpToEnd: s.interpToEnd,
  };
}

function buildEmitter(s: PlaygroundState): EmitterConfig {
  return {
    amount: s.amount,
    lifetime: s.lifetime,
    oneShot: s.oneShot,
    explosiveness: s.explosiveness,
    preprocess: s.oneShot ? 0 : 0.6,
    material: buildMaterial(s),
  };
}

// ============================================================
// Component
// ============================================================

export function ParticlePlayground() {
  const [state, setState] = useState<PlaygroundState>(DEFAULTS);
  const [copied, setCopied] = useState(false);

  const update = useCallback(
    (partial: Partial<PlaygroundState>) =>
      setState((prev) => ({ ...prev, ...partial })),
    [],
  );

  const reset = useCallback(() => setState(DEFAULTS), []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ParticleEngine | null>(null);

  // Create the engine once, mutate its material/config on state changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ParticleEngine(canvas, {
      emitter: buildEmitter(DEFAULTS),
      seed: 1,
      blendMode: DEFAULTS.blendMode,
    });
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync state → engine on every render. Mutation is safe because the
  // engine reads material fields every frame.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const newMaterial = buildMaterial(state);
    Object.assign(engine.emitter.material, newMaterial);
    engine.emitter.config.lifetime = state.lifetime;
    engine.emitter.config.oneShot = state.oneShot;
    engine.emitter.config.explosiveness = state.explosiveness;
    engine.renderer.blendMode = state.blendMode;
  }, [state]);

  const gdscript = useMemo(() => toGDScript(buildEmitter(state)), [state]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(gdscript);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  }, [gdscript]);

  const handleRestart = useCallback(() => {
    engineRef.current?.restart();
  }, []);

  return (
    <div className={styles.root}>
      <div className={styles.main}>
        <div className={styles.stage}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            width={480}
            height={320}
            aria-label="Particle preview"
          />
          <div className={styles.stageOverlay}>
            <span className={styles.badge}>PREVIEW</span>
            <button className={styles.restartBtn} type="button" onClick={handleRestart}>
              ↻ RESTART
            </button>
          </div>
        </div>

        <div className={styles.inspector}>
          <Section title="Emission">
            <PillRow
              label="Shape"
              options={["point", "sphere", "box", "ring"] as const}
              value={state.shape}
              onChange={(v) => update({ shape: v })}
            />
            {state.shape === "sphere" && (
              <Slider
                label="sphere_radius"
                min={0}
                max={80}
                step={1}
                value={state.sphereRadius}
                onChange={(v) => update({ sphereRadius: v })}
              />
            )}
            {state.shape === "box" && (
              <>
                <Slider
                  label="box_extents.x"
                  min={0}
                  max={120}
                  step={1}
                  value={state.boxX}
                  onChange={(v) => update({ boxX: v })}
                />
                <Slider
                  label="box_extents.y"
                  min={0}
                  max={120}
                  step={1}
                  value={state.boxY}
                  onChange={(v) => update({ boxY: v })}
                />
              </>
            )}
            {state.shape === "ring" && (
              <>
                <Slider
                  label="ring_inner_radius"
                  min={0}
                  max={100}
                  step={1}
                  value={state.ringInner}
                  onChange={(v) => update({ ringInner: v })}
                />
                <Slider
                  label="ring_radius"
                  min={0}
                  max={120}
                  step={1}
                  value={state.ringOuter}
                  onChange={(v) => update({ ringOuter: v })}
                />
              </>
            )}
          </Section>

          <Section title="Direction & velocity">
            <Slider
              label="direction (°)"
              min={-180}
              max={180}
              step={1}
              value={state.directionAngle}
              onChange={(v) => update({ directionAngle: v })}
            />
            <Slider
              label="spread (°)"
              min={0}
              max={180}
              step={1}
              value={state.spread}
              onChange={(v) => update({ spread: v })}
            />
            <Slider
              label="initial_velocity_min"
              min={0}
              max={400}
              step={1}
              value={state.vMin}
              onChange={(v) => update({ vMin: Math.min(v, state.vMax) })}
            />
            <Slider
              label="initial_velocity_max"
              min={0}
              max={400}
              step={1}
              value={state.vMax}
              onChange={(v) => update({ vMax: Math.max(v, state.vMin) })}
            />
          </Section>

          <Section title="Dynamics">
            <Slider
              label="gravity.y"
              min={-200}
              max={400}
              step={5}
              value={state.gravityY}
              onChange={(v) => update({ gravityY: v })}
            />
            <Slider
              label="damping_min"
              min={0}
              max={4}
              step={0.05}
              value={state.dampingMin}
              onChange={(v) => update({ dampingMin: Math.min(v, state.dampingMax) })}
              format={(v) => v.toFixed(2)}
            />
            <Slider
              label="damping_max"
              min={0}
              max={4}
              step={0.05}
              value={state.dampingMax}
              onChange={(v) => update({ dampingMax: Math.max(v, state.dampingMin) })}
              format={(v) => v.toFixed(2)}
            />
            <Toggle
              label="damping_as_friction"
              value={state.dampingAsFriction}
              onChange={(v) => update({ dampingAsFriction: v })}
            />
            <Slider
              label="linear_accel"
              min={-200}
              max={200}
              step={5}
              value={state.linearAccel}
              onChange={(v) => update({ linearAccel: v })}
            />
            <Slider
              label="radial_accel"
              min={-200}
              max={200}
              step={5}
              value={state.radialAccel}
              onChange={(v) => update({ radialAccel: v })}
            />
            <Slider
              label="tangential_accel"
              min={-200}
              max={200}
              step={5}
              value={state.tangentialAccel}
              onChange={(v) => update({ tangentialAccel: v })}
            />
          </Section>

          <Section title="Appearance">
            <Slider
              label="scale_min"
              min={1}
              max={24}
              step={0.5}
              value={state.scaleMin}
              onChange={(v) => update({ scaleMin: Math.min(v, state.scaleMax) })}
              format={(v) => v.toFixed(1)}
            />
            <Slider
              label="scale_max"
              min={1}
              max={32}
              step={0.5}
              value={state.scaleMax}
              onChange={(v) => update({ scaleMax: Math.max(v, state.scaleMin) })}
              format={(v) => v.toFixed(1)}
            />
            <PillRow
              label="scale_curve preset"
              options={Object.keys(SCALE_CURVES) as Array<keyof typeof SCALE_CURVES>}
              value={state.scaleCurve}
              onChange={(v) => update({ scaleCurve: v })}
            />
            <PillRow
              label="color_ramp preset"
              options={Object.keys(COLOR_RAMPS) as Array<keyof typeof COLOR_RAMPS>}
              value={state.colorRamp}
              onChange={(v) => update({ colorRamp: v })}
            />
            <PillRow
              label="alpha_curve preset"
              options={Object.keys(ALPHA_CURVES) as Array<keyof typeof ALPHA_CURVES>}
              value={state.alphaCurve}
              onChange={(v) => update({ alphaCurve: v })}
            />
            <PillRow
              label="blend_mode"
              options={["normal", "add", "multiply", "screen"] as const}
              value={state.blendMode}
              onChange={(v) => update({ blendMode: v })}
            />
          </Section>

          <Section title="Lifetime">
            <Slider
              label="amount"
              min={10}
              max={1200}
              step={10}
              value={state.amount}
              onChange={(v) => update({ amount: v })}
            />
            <Slider
              label="lifetime"
              min={0.1}
              max={5}
              step={0.05}
              value={state.lifetime}
              onChange={(v) => update({ lifetime: v })}
              format={(v) => `${v.toFixed(2)}s`}
            />
            <Toggle
              label="one_shot"
              value={state.oneShot}
              onChange={(v) => update({ oneShot: v })}
            />
            <Slider
              label="explosiveness"
              min={0}
              max={1}
              step={0.05}
              value={state.explosiveness}
              onChange={(v) => update({ explosiveness: v })}
              format={(v) => v.toFixed(2)}
            />
            <Slider
              label="amount_ratio (4.2+)"
              min={0}
              max={1}
              step={0.05}
              value={state.amountRatio}
              onChange={(v) => update({ amountRatio: v })}
              format={(v) => v.toFixed(2)}
            />
            <Slider
              label="interp_to_end (4.2+)"
              min={0}
              max={1}
              step={0.05}
              value={state.interpToEnd}
              onChange={(v) => update({ interpToEnd: v })}
              format={(v) => v.toFixed(2)}
            />
          </Section>
        </div>
      </div>

      <div className={styles.footer}>
        <div className={styles.summary}>
          <span className={styles.summaryLabel}>Live config</span>
          <code className={styles.summaryCode}>
            {state.shape}, {state.amount} × {state.lifetime.toFixed(1)}s,{" "}
            {state.blendMode}
          </code>
        </div>
        <div className={styles.footerActions}>
          <button type="button" className={styles.secondaryBtn} onClick={reset}>
            Reset
          </button>
          <button type="button" className={styles.copyBtn} onClick={handleCopy}>
            {copied ? "✓ Copied!" : "Copy as GDScript"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Primitive controls
// ============================================================

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>{title}</h3>
      <div className={styles.sectionBody}>{children}</div>
    </section>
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

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className={styles.toggle}>
      <span className={styles.toggleLabel}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`${styles.toggleSwitch} ${value ? styles.toggleOn : ""}`}
      >
        <span className={styles.toggleKnob} />
      </button>
    </label>
  );
}

function PillRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className={styles.pills}>
      <div className={styles.pillLabel}>{label}</div>
      <div className={styles.pillRow}>
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`${styles.pill} ${opt === value ? styles.pillActive : ""}`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
