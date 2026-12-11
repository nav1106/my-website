import { useEffect } from "react";
import Lenis from "lenis";
import { useReducedMotion } from "motion/react";
import Hero from "./components/Hero.jsx";
import About from "./components/About.jsx";
import ProjectsRunway from "./components/ProjectsRunway.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";
import { useTheme } from "./theme/useTheme.js";
import "./components/Footer.css";

export default function App() {
  const reducedMotion = !!useReducedMotion();
  const { theme, toggle } = useTheme(reducedMotion);

  // Inertial smooth scroll; native scrolling when reduced motion is on.
  useEffect(() => {
    if (reducedMotion) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.09, wheelMultiplier: 0.9 });
    return () => lenis.destroy();
  }, [reducedMotion]);

  return (
    <>
      <ThemeToggle theme={theme} onToggle={toggle} />
      <main>
        <Hero theme={theme} reducedMotion={reducedMotion} />
        <About />
        <ProjectsRunway />
      </main>
      <footer className="footer">
        <span aria-hidden="true">&lt;°)))彡</span>
        <span>© {new Date().getFullYear()} Navnita Krishnan</span>
      </footer>
    </>
  );
}
