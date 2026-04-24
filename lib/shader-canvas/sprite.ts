/**
 * Procedurally draws a stylized character silhouette to a 2D canvas. Used as
 * the input "texture" for shader demos so pages don't need to ship PNG assets.
 *
 * The silhouette is intentionally flat (single color) so shader effects
 * (dissolve, hit-flash, hologram) read clearly — the demo is about the shader,
 * not the sprite.
 */
export function makeTestSpriteCanvas(
  size = 256,
  color = "#8aa4cc",
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const s = (n: number) => (n / 256) * size;

  ctx.clearRect(0, 0, size, size);

  // A simple character silhouette — head, torso, arms, legs.
  ctx.fillStyle = color;
  ctx.lineJoin = "round";

  // Head
  ctx.beginPath();
  ctx.arc(s(128), s(78), s(34), 0, Math.PI * 2);
  ctx.fill();

  // Torso (rounded)
  ctx.beginPath();
  ctx.roundRect(s(94), s(116), s(68), s(96), s(14));
  ctx.fill();

  // Arms
  ctx.beginPath();
  ctx.roundRect(s(64), s(124), s(26), s(78), s(12));
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(s(166), s(124), s(26), s(78), s(12));
  ctx.fill();

  // Legs
  ctx.beginPath();
  ctx.roundRect(s(100), s(210), s(22), s(42), s(10));
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(s(134), s(210), s(22), s(42), s(10));
  ctx.fill();

  // Highlight bar across chest — gives shader effects something to bite into
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.beginPath();
  ctx.roundRect(s(102), s(136), s(52), s(8), s(4));
  ctx.fill();

  return canvas;
}
