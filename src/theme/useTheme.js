import { useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";

const KEY = "theme";
const systemTheme = () => (window.matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "day");

function readInitial() {
  // index.html already set data-theme before paint; trust it.
  const attr = document.documentElement.dataset.theme;
  return attr === "day" || attr === "night" ? attr : systemTheme();
}

function apply(theme) {
  document.documentElement.dataset.theme = theme;
}

/**
 * Night pond / day pond. Follows the system until the visitor picks one,
 * then remembers the choice.
 */
export function useTheme(reducedMotion) {
  const [theme, setTheme] = useState(readInitial);

  // Follow system changes only while there is no saved override.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (localStorage.getItem(KEY)) return;
      const next = systemTheme();
      apply(next);
      setTheme(next);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Toggle with a circular ripple spreading from (x, y).
  const toggle = useCallback(
    (x, y) => {
      const next = theme === "night" ? "day" : "night";
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* private mode: ignore */
      }

      const swap = () => {
        flushSync(() => setTheme(next));
        apply(next);
      };

      if (!document.startViewTransition || reducedMotion) {
        swap();
        return;
      }

      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const transition = document.startViewTransition(swap);
      transition.ready
        .then(() => {
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 750, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
          );
        })
        .catch(() => {});
    },
    [theme, reducedMotion],
  );

  return { theme, toggle };
}
