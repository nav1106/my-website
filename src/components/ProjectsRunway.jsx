import { useCallback, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import AsciiThumb from "./AsciiThumb.jsx";
import Reveal from "./Reveal.jsx";
import { projects } from "../data/projects.js";
import "./ProjectsRunway.css";

const SPRING = { type: "spring", stiffness: 260, damping: 32, mass: 0.9 };

export default function ProjectsRunway() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const dragged = useRef(false);
  const count = projects.length;
  const many = count > 1;

  const go = useCallback((i) => setActive(Math.max(0, Math.min(count - 1, i))), [count]);

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(active - 1);
    }
  };

  const transition = reduced ? { duration: 0 } : SPRING;

  return (
    <section className="projects" id="projects" aria-labelledby="projects-heading">
      <div className="projects-ghost" aria-hidden="true">
        projects
      </div>

      <Reveal as="h2" id="projects-heading" text="Projects" className="section-heading" />

      <div
        className="runway"
        role="region"
        aria-roledescription="carousel"
        aria-label="Projects"
        tabIndex={many ? 0 : -1}
        onKeyDown={many ? onKeyDown : undefined}
      >
        <motion.div
          className="runway-stage"
          drag={many && !reduced ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onPointerDown={() => (dragged.current = false)}
          onDragStart={() => (dragged.current = true)}
          onDragEnd={(_, info) => {
            const swipe = info.offset.x + info.velocity.x * 0.2;
            if (swipe < -60) go(active + 1);
            else if (swipe > 60) go(active - 1);
          }}
        >
          {projects.map((p, i) => {
            const offset = i - active;
            const isActive = offset === 0;
            const far = Math.abs(offset) > 1;
            return (
              <motion.article
                key={p.title}
                className={`runway-card${isActive ? " is-active" : ""}`}
                initial={false}
                animate={{
                  x: `${offset * 78}%`,
                  scale: isActive ? 1 : 0.8,
                  opacity: far ? 0 : isActive ? 1 : 0.4,
                  filter: isActive ? "blur(0px)" : "blur(3px)",
                }}
                transition={transition}
                style={{ zIndex: 10 - Math.abs(offset), pointerEvents: far ? "none" : "auto" }}
                aria-hidden={!isActive}
              >
                {isActive ? (
                  <a
                    className="runway-link"
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    onClick={(e) => dragged.current && e.preventDefault()}
                  >
                    <CardBody project={p} play />
                  </a>
                ) : (
                  <button
                    type="button"
                    className="runway-link"
                    tabIndex={-1}
                    onClick={() => !dragged.current && go(i)}
                  >
                    <CardBody project={p} play={false} />
                  </button>
                )}
              </motion.article>
            );
          })}
        </motion.div>

        {many && (
          <div className="runway-controls">
            <button
              type="button"
              className="runway-arrow"
              onClick={() => go(active - 1)}
              disabled={active === 0}
              aria-label="Previous project"
            >
              ←
            </button>
            <ol className="runway-dots">
              {projects.map((p, i) => (
                <li key={p.title}>
                  <button
                    type="button"
                    className={`runway-dot${i === active ? " is-active" : ""}`}
                    onClick={() => go(i)}
                    aria-label={`Project ${i + 1} of ${count}: ${p.title}`}
                    aria-current={i === active ? "true" : undefined}
                  >
                    <span className="runway-dot-num">{String(i + 1).padStart(2, "0")}</span>
                    <pre className="runway-dot-art" aria-hidden="true">
                      {p.ascii.replace(/^\n/, "")}
                    </pre>
                  </button>
                </li>
              ))}
            </ol>
            <button
              type="button"
              className="runway-arrow"
              onClick={() => go(active + 1)}
              disabled={active === count - 1}
              aria-label="Next project"
            >
              →
            </button>
          </div>
        )}

        <p className="sr-only" aria-live="polite">
          {`Project ${active + 1} of ${count}: ${projects[active].title}`}
        </p>
      </div>
    </section>
  );
}

function CardBody({ project, play }) {
  return (
    <>
      <AsciiThumb art={project.ascii} play={play} className="runway-art" />
      <div className="runway-meta">
        <h3 className="runway-title">{project.title}</h3>
        <p className="runway-desc">{project.description}</p>
        <div className="runway-foot">
          {project.tags?.length > 0 && (
            <ul className="runway-tags">
              {project.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          <span className="runway-visit" aria-hidden="true">
            visit →
          </span>
        </div>
      </div>
    </>
  );
}
