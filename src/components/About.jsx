import Reveal from "./Reveal.jsx";
import { about } from "../data/profile.js";
import "./About.css";

export default function About() {
  return (
    <section className="about" aria-labelledby="about-heading">
      <div className="about-lip" aria-hidden="true">
        ~ ≈ ~ ≈ ~
      </div>
      <div className="about-inner">
        <Reveal as="h2" id="about-heading" text={about.heading} className="about-heading" />
        {about.lines.map((line, i) => (
          <Reveal key={i} text={line} className="about-line" delay={0.15 + i * 0.25} stagger={0.025} />
        ))}
      </div>
    </section>
  );
}
