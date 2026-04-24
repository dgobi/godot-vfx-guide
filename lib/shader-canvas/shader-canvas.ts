/**
 * Minimal WebGL1 fullscreen-fragment-shader runtime.
 *
 * Each ShaderCanvas:
 *  - compiles the given fragment shader with a canonical fullscreen-quad vertex shader
 *  - uploads up to one texture (u_tex) from a <canvas>, <image>, or ImageBitmap
 *  - pushes uniforms each frame
 *  - auto-runs a rAF loop updating u_time
 *  - respects prefers-reduced-motion (freezes time at 0)
 *  - pauses when the canvas scrolls off-screen (IntersectionObserver)
 */

export type UniformValue = number | [number, number] | [number, number, number] | [number, number, number, number];

export interface ShaderCanvasOptions {
  canvas: HTMLCanvasElement;
  fragment: string;
  texture?: HTMLCanvasElement | HTMLImageElement | ImageBitmap;
  getUniforms: (t: number) => Record<string, UniformValue>;
}

const VERTEX_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

export class ShaderCanvas {
  private gl: WebGLRenderingContext | null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private uniformLocs = new Map<string, WebGLUniformLocation | null>();
  private startTs = 0;
  private rafId: number | null = null;
  private io: IntersectionObserver | null = null;
  private visible = true;
  private reducedMotion = false;
  private motionMql: MediaQueryList | null = null;
  // Initialized with a no-op so early returns from the constructor
  // (no WebGL context, compile failure) still leave the field valid.
  private onMotionChange: () => void = () => {};

  constructor(private readonly opts: ShaderCanvasOptions) {
    const gl = opts.canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false });
    this.gl = gl;
    if (!gl) return;

    this.program = this.buildProgram(gl, VERTEX_SRC, opts.fragment);
    if (!this.program) return;

    this.setupQuad(gl, this.program);
    if (opts.texture) this.uploadTexture(gl, opts.texture);

    this.onMotionChange = () => {
      this.reducedMotion = this.motionMql?.matches ?? false;
    };

    if (typeof window !== "undefined") {
      this.motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.reducedMotion = this.motionMql.matches;
      this.motionMql.addEventListener("change", this.onMotionChange);
    }

    this.setupObserver();
    this.render(performance.now(), true);
  }

  start(): void {
    if (this.rafId != null) return;
    this.startTs = 0;
    const tick = (ts: number) => {
      if (!this.visible) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      this.render(ts, false);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    if (this.rafId != null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  dispose(): void {
    this.stop();
    this.io?.disconnect();
    this.io = null;
    this.motionMql?.removeEventListener("change", this.onMotionChange);
    this.motionMql = null;
    const gl = this.gl;
    if (gl) {
      if (this.texture) gl.deleteTexture(this.texture);
      if (this.program) gl.deleteProgram(this.program);
    }
  }

  /** Force a single render outside the rAF loop (e.g. after an input event). */
  renderNow(): void {
    this.render(performance.now(), false);
  }

  // --------------------------------------------------------------------

  private render(ts: number, isInitial: boolean): void {
    const gl = this.gl;
    if (!gl || !this.program) return;

    if (this.startTs === 0) this.startTs = ts;
    const time = this.reducedMotion ? 0 : (ts - this.startTs) / 1000;

    const { canvas } = this.opts;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);

    const uniforms = this.opts.getUniforms(time);
    for (const [name, value] of Object.entries(uniforms)) {
      const loc = this.uniformLoc(name);
      if (!loc) continue;
      if (typeof value === "number") gl.uniform1f(loc, value);
      else if (value.length === 2) gl.uniform2f(loc, value[0], value[1]);
      else if (value.length === 3) gl.uniform3f(loc, value[0], value[1], value[2]);
      else gl.uniform4f(loc, value[0], value[1], value[2], value[3]);
    }

    // Always-set built-ins
    const uTime = this.uniformLoc("u_time");
    if (uTime) gl.uniform1f(uTime, time);

    const uRes = this.uniformLoc("u_resolution");
    if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);

    if (this.texture) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      const uTex = this.uniformLoc("u_tex");
      if (uTex) gl.uniform1i(uTex, 0);
    }

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Silence unused-var warnings in strict mode
    void isInitial;
  }

  private uniformLoc(name: string): WebGLUniformLocation | null {
    const cached = this.uniformLocs.get(name);
    if (cached !== undefined) return cached;
    const gl = this.gl;
    if (!gl || !this.program) return null;
    const loc = gl.getUniformLocation(this.program, name);
    this.uniformLocs.set(name, loc);
    return loc;
  }

  private buildProgram(
    gl: WebGLRenderingContext,
    vertexSrc: string,
    fragmentSrc: string,
  ): WebGLProgram | null {
    const vs = this.compileShader(gl, gl.VERTEX_SHADER, vertexSrc);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, fragmentSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("shader program link failed:", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return prog;
  }

  private compileShader(
    gl: WebGLRenderingContext,
    type: number,
    src: string,
  ): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("shader compile failed:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  private setupQuad(gl: WebGLRenderingContext, program: WebGLProgram): void {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  }

  private uploadTexture(
    gl: WebGLRenderingContext,
    source: HTMLCanvasElement | HTMLImageElement | ImageBitmap,
  ): void {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      source,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.texture = tex;
  }

  private setupObserver(): void {
    if (typeof IntersectionObserver === "undefined") return;
    this.io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) this.visible = entry.isIntersecting;
      },
      { threshold: 0 },
    );
    this.io.observe(this.opts.canvas);
  }
}

/** Parse a CSS hex color ("#rrggbb") into [r, g, b] floats in 0..1. */
export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return [r, g, b];
}
