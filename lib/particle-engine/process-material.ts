import type { ColorStop, Rgba } from "./types";

/**
 * Sample a numeric curve at t ∈ [0, 1]. The curve is stored as an array of
 * values; we linearly interpolate between the two neighboring samples.
 * Length 0 → 1, length 1 → constant.
 */
export function sampleCurve(curve: number[], t: number): number {
  if (curve.length === 0) return 1;
  if (curve.length === 1) return curve[0];
  const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
  const scaled = clamped * (curve.length - 1);
  const i0 = Math.floor(scaled);
  const i1 = Math.min(curve.length - 1, i0 + 1);
  const f = scaled - i0;
  return curve[i0] * (1 - f) + curve[i1] * f;
}

const HEX_RE = /^#([a-fA-F0-9]{3}|[a-fA-F0-9]{4}|[a-fA-F0-9]{6}|[a-fA-F0-9]{8})$/;
const RGBA_RE = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/;

export function parseColor(input: string): Rgba {
  const s = input.trim();

  const hex = HEX_RE.exec(s);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) {
      h = h
        .split("")
        .map((c) => c + c)
        .join("");
    }
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return { r, g, b, a };
  }

  const rgba = RGBA_RE.exec(s);
  if (rgba) {
    return {
      r: Math.round(parseFloat(rgba[1])),
      g: Math.round(parseFloat(rgba[2])),
      b: Math.round(parseFloat(rgba[3])),
      a: rgba[4] !== undefined ? parseFloat(rgba[4]) : 1,
    };
  }

  return { r: 255, g: 255, b: 255, a: 1 };
}

export function lerpRgba(a: Rgba, b: Rgba, t: number): Rgba {
  const f = t < 0 ? 0 : t > 1 ? 1 : t;
  return {
    r: Math.round(a.r + (b.r - a.r) * f),
    g: Math.round(a.g + (b.g - a.g) * f),
    b: Math.round(a.b + (b.b - a.b) * f),
    a: a.a + (b.a - a.a) * f,
  };
}

/** Sample a color ramp at t ∈ [0, 1]. Assumes stops are sorted by offset. */
export function sampleRamp(ramp: ColorStop[], t: number): Rgba {
  if (ramp.length === 0) return { r: 255, g: 255, b: 255, a: 1 };
  if (ramp.length === 1) return parseColor(ramp[0].color);

  const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
  // Below first / above last stop → clamp to edge.
  if (clamped <= ramp[0].offset) return parseColor(ramp[0].color);
  if (clamped >= ramp[ramp.length - 1].offset)
    return parseColor(ramp[ramp.length - 1].color);

  for (let i = 0; i < ramp.length - 1; i++) {
    const s0 = ramp[i];
    const s1 = ramp[i + 1];
    if (clamped >= s0.offset && clamped <= s1.offset) {
      const span = s1.offset - s0.offset;
      const localT = span === 0 ? 0 : (clamped - s0.offset) / span;
      return lerpRgba(parseColor(s0.color), parseColor(s1.color), localT);
    }
  }
  return parseColor(ramp[ramp.length - 1].color);
}

export function rgbaString(c: Rgba): string {
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a.toFixed(3)})`;
}
