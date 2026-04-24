/**
 * Godot-parity easing functions. `TRANS_X × EASE_Y` maps to
 * getEased(trans, ease) → (t: 0..1) → value.
 *
 * Ported from godot-vfx-guide-prototype.html (which is the
 * visual source of truth). Any tweak here must keep the
 * reference-line behavior on the curve SVG intact.
 */

export type TransitionName =
  | "linear"
  | "sine"
  | "quad"
  | "cubic"
  | "quart"
  | "quint"
  | "expo"
  | "circ"
  | "back"
  | "elastic"
  | "bounce"
  | "spring";

export type EaseDirection = "in" | "out" | "in_out" | "out_in";

export const TRANSITIONS: TransitionName[] = [
  "linear",
  "sine",
  "quad",
  "cubic",
  "quart",
  "quint",
  "expo",
  "circ",
  "back",
  "elastic",
  "bounce",
  "spring",
];

export const EASES: EaseDirection[] = ["in", "out", "in_out", "out_in"];

const TAU = Math.PI * 2;

type UnaryEasing = (t: number) => number;

function bounceOut(t: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) {
    t -= 1.5 / d1;
    return n1 * t * t + 0.75;
  }
  if (t < 2.5 / d1) {
    t -= 2.25 / d1;
    return n1 * t * t + 0.9375;
  }
  t -= 2.625 / d1;
  return n1 * t * t + 0.984375;
}

/** In-variant "base" transitions. EASE_IN == transFn; other eases are derived. */
const T: Record<TransitionName, UnaryEasing> = {
  linear: (t) => t,
  sine: (t) => 1 - Math.cos((t * Math.PI) / 2),
  quad: (t) => t * t,
  cubic: (t) => t * t * t,
  quart: (t) => t * t * t * t,
  quint: (t) => t * t * t * t * t,
  expo: (t) => (t === 0 ? 0 : Math.pow(2, 10 * (t - 1))),
  circ: (t) => 1 - Math.sqrt(1 - t * t),
  back: (t) => {
    const s = 1.70158;
    return t * t * ((s + 1) * t - s);
  },
  elastic: (t) => {
    if (t === 0) return 0;
    if (t === 1) return 1;
    const p = 0.3;
    const s = p / 4;
    return -Math.pow(2, 10 * (t - 1)) * Math.sin(((t - 1 - s) * TAU) / p);
  },
  // For bounce, the library-standard base is bounceOut, not bounceIn —
  // getEased() special-cases bounce so IN/OUT/IN_OUT/OUT_IN all compose
  // from bounceOut.
  bounce: (t) => 1 - bounceOut(1 - t),
  spring: (t) => {
    if (t === 0) return 0;
    if (t === 1) return 1;
    const damping = 6;
    const frequency = 4.5;
    return 1 - Math.exp(-damping * t) * Math.cos(frequency * Math.PI * t);
  },
};

function applyEase(fn: UnaryEasing, ease: EaseDirection): UnaryEasing {
  if (ease === "in") return fn;
  if (ease === "out") return (t) => 1 - fn(1 - t);
  if (ease === "in_out")
    return (t) =>
      t < 0.5 ? fn(t * 2) / 2 : 1 - fn((1 - t) * 2) / 2;
  return (t) =>
    t < 0.5 ? (1 - fn(1 - t * 2)) / 2 : 0.5 + fn((t - 0.5) * 2) / 2;
}

export function getEased(
  trans: TransitionName,
  ease: EaseDirection,
): UnaryEasing {
  if (trans === "bounce") {
    if (ease === "out") return bounceOut;
    if (ease === "in") return (t) => 1 - bounceOut(1 - t);
    if (ease === "in_out")
      return (t) =>
        t < 0.5 ? (1 - bounceOut(1 - t * 2)) / 2 : (1 + bounceOut(t * 2 - 1)) / 2;
    return (t) =>
      t < 0.5 ? bounceOut(t * 2) / 2 : 0.5 + (1 - bounceOut((1 - t) * 2)) / 2;
  }
  return applyEase(T[trans], ease);
}
