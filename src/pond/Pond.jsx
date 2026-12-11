import { useEffect, useRef, useState } from "react";
import { createPond } from "./engine.js";

/**
 * Mounts the ASCII koi pond canvas.
 * - exclusionRef: the DOM block (name + socials) koi must swim around.
 * - scrollProgress: a Motion value 0..1 for the "sinking" parallax.
 */
export default function Pond({ theme, reducedMotion, exclusionRef, scrollProgress }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [ready, setReady] = useState(false);

  // Create the engine once fonts are ready (glyph tiles need the mono font).
  useEffect(() => {
    const canvas = canvasRef.current;
    const engine = createPond(canvas, { theme, reducedMotion });
    engineRef.current = engine;
    let disposed = false;

    const measure = () => {
      const r = canvas.getBoundingClientRect();
      engine.resize(r.width, r.height);
      const block = exclusionRef.current;
      if (block) {
        const b = block.getBoundingClientRect();
        engine.setExclusion({ x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height });
      }
    };

    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    if (exclusionRef.current) ro.observe(exclusionRef.current);

    const visible = { onScreen: false, tab: !document.hidden };
    const sync = () => engine.setActive(visible.onScreen && visible.tab);
    const io = new IntersectionObserver(([entry]) => {
      visible.onScreen = entry.isIntersecting;
      sync();
    });
    const onVisibility = () => {
      visible.tab = !document.hidden;
      sync();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const local = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, inside: e.clientY >= r.top && e.clientY <= r.bottom };
    };
    const onMove = (e) => {
      const p = local(e);
      if (p.inside) engine.pointerMove(p.x, p.y);
      else engine.pointerLeave();
    };
    const onLeave = () => engine.pointerLeave();
    const onClick = (e) => {
      const p = local(e);
      engine.click(p.x, p.y);
    };
    const onTouchEnd = (e) => {
      if (e.pointerType !== "mouse") engine.pointerLeave();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);
    canvas.addEventListener("pointerdown", onMove);
    window.addEventListener("pointerup", onTouchEnd);
    window.addEventListener("pointercancel", onTouchEnd);

    const fontsReady = document.fonts?.load
      ? Promise.all([
          document.fonts.load('600 16px "JetBrains Mono"'),
          document.fonts.load('400 16px "JetBrains Mono"'),
        ]).catch(() => {})
      : Promise.resolve();

    fontsReady.then(() => {
      if (disposed) return;
      measure();
      io.observe(canvas);
      setReady(true);
    });

    return () => {
      disposed = true;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
      canvas.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onTouchEnd);
      window.removeEventListener("pointercancel", onTouchEnd);
      engine.destroy();
    };
    // The engine is created once; theme/motion changes are pushed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    if (!scrollProgress) return;
    return scrollProgress.on("change", (v) => engineRef.current?.setScroll(v));
  }, [scrollProgress]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pond-canvas${ready ? " is-ready" : ""}`}
    />
  );
}
