import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import Pond from "../pond/Pond.jsx";
import NowPlaying from "./NowPlaying.jsx";
import { GithubIcon, LinkedinIcon, MailIcon } from "./icons.jsx";
import { socialLinks } from "../data/profile.js";
import "./Hero.css";

const EASE = [0.22, 1, 0.36, 1];

export default function Hero({ theme, reducedMotion }) {
  const sectionRef = useRef(null);
  const blockRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });

  // "Sinking into the pond": the pond lags behind, blurs and darkens while About rises.
  const pondY = useTransform(scrollYProgress, [0, 1], ["0%", reducedMotion ? "0%" : "38%"]);
  const pondBlur = useTransform(scrollYProgress, [0, 0.9], ["blur(0px)", reducedMotion ? "blur(0px)" : "blur(6px)"]);
  const depth = useTransform(scrollYProgress, [0, 0.9], [0, reducedMotion ? 0.4 : 0.75]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", reducedMotion ? "0%" : "-18%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);

  const links = [
    { href: socialLinks.github, icon: <GithubIcon />, label: "GitHub" },
    { href: socialLinks.linkedin, icon: <LinkedinIcon />, label: "LinkedIn" },
    { href: socialLinks.email, icon: <MailIcon />, label: "Email" },
  ];

  return (
    <section ref={sectionRef} className="hero">
      <motion.div className="hero-pond" style={{ y: pondY, filter: pondBlur }}>
        <Pond theme={theme} reducedMotion={reducedMotion} exclusionRef={blockRef} scrollProgress={scrollYProgress} />
        <motion.div className="hero-depth" style={{ opacity: depth }} aria-hidden="true" />
      </motion.div>

      {/* Static wrapper is measured for the koi exclusion zone; the inner block moves. */}
      <div className="hero-block" ref={blockRef}>
        <motion.div className="hero-inner" style={{ y: contentY, opacity: contentOpacity }}>
          <motion.h1
            className="hero-name"
            initial={reducedMotion ? false : { opacity: 0, y: 18, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 1.1, ease: EASE, delay: 0.15 }}
          >
            Navnita Krishnan
          </motion.h1>

          <motion.div
            className="hero-divider"
            aria-hidden="true"
            initial={reducedMotion ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.55 }}
          >
            <span>~</span>
          </motion.div>

          <motion.ul
            className="hero-links"
            initial="hidden"
            animate="shown"
            transition={{ staggerChildren: 0.08, delayChildren: 0.7 }}
          >
            {links.map(({ href, icon, label }) => (
              <motion.li
                key={label}
                variants={
                  reducedMotion
                    ? undefined
                    : { hidden: { opacity: 0, y: 10 }, shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }
                }
              >
                <a
                  href={href}
                  target={label === "Email" ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                >
                  {icon}
                </a>
              </motion.li>
            ))}
          </motion.ul>

          <NowPlaying />
        </motion.div>
      </div>

      <motion.div className="hero-scroll" style={{ opacity: contentOpacity }} aria-hidden="true">
        <span>scroll</span>
        <span className="hero-scroll-glyph">≈</span>
      </motion.div>
    </section>
  );
}
