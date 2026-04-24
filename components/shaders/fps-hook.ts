import { useEffect, useRef, useState } from "react";

/**
 * Small FPS counter for shader demos. Samples frame times on rAF and
 * emits a rounded FPS value at ~2Hz so the readout doesn't flicker.
 */
export function useFps(): number {
  const [fps, setFps] = useState(60);
  const raf = useRef<number | null>(null);
  const lastTs = useRef(0);
  const samples = useRef<number[]>([]);
  const lastEmit = useRef(0);

  useEffect(() => {
    const tick = (ts: number) => {
      if (lastTs.current > 0) {
        const dt = ts - lastTs.current;
        if (dt > 0 && dt < 200) samples.current.push(1000 / dt);
        if (samples.current.length > 60) samples.current.shift();
      }
      lastTs.current = ts;

      if (ts - lastEmit.current > 500 && samples.current.length > 4) {
        const avg =
          samples.current.reduce((a, b) => a + b, 0) / samples.current.length;
        setFps(Math.round(avg));
        lastEmit.current = ts;
      }

      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current != null) cancelAnimationFrame(raf.current);
    };
  }, []);

  return fps;
}
