import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { SCRAMBLE } from "../pond/glyphs.js";

const DURATION = 450;

function clean(art) {
  return art.replace(/^\n/, "");
}

/**
 * Glyph art that "decodes" (scrambles into place) whenever `play` becomes true.
 */
export default function AsciiThumb({ art, play, className }) {
  const target = clean(art);
  const reduced = useReducedMotion();
  // Only holds a value while the decode animation runs.
  const [scrambled, setScrambled] = useState(null);
  const raf = useRef(0);
  const text = play && !reduced && scrambled !== null ? scrambled : target;

  useEffect(() => {
    if (!play || reduced) return;
    const start = performance.now();
    const chars = [...target];
    // Each character resolves at its own moment, sweeping roughly left to right.
    const lineLen = Math.max(...target.split("\n").map((l) => l.length), 1);
    let col = 0;
    const reveal = chars.map((ch) => {
      if (ch === "\n") {
        col = 0;
        return 0;
      }
      const r = (col / lineLen) * 0.6 + Math.random() * 0.4;
      col++;
      return r;
    });

    const tick = (now) => {
      const p = Math.min(1, (now - start) / DURATION);
      let out = "";
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        if (ch === "\n" || ch === " " || p >= reveal[i]) out += ch;
        else out += SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];
      }
      if (p < 1) {
        setScrambled(out);
        raf.current = requestAnimationFrame(tick);
      } else {
        setScrambled(null);
      }
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf.current);
      setScrambled(null);
    };
  }, [play, target, reduced]);

  return (
    <pre className={className} aria-hidden="true">
      {text}
    </pre>
  );
}
