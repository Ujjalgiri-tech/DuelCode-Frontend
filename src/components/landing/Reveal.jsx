import { motion, useReducedMotion } from "motion/react";

const EASE = [0.22, 1, 0.36, 1];

/** Scroll-triggered reveal that respects prefers-reduced-motion. */
export function Reveal({ children, delay = 0, y = 26, className = "", as = "div", amount = 0.18 }) {
  const reduce = useReducedMotion();
  const Tag = motion[as] || motion.div;
  return (
    <Tag
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.65, delay, ease: EASE }}
    >
      {children}
    </Tag>
  );
}

export function SectionHeading({ eyebrow, title, text, align = "center", id }) {
  return (
    <div className={`dc-section-heading${align === "left" ? " dc-section-heading--left" : ""}`} id={id}>
      {eyebrow && <span className="dc-eyebrow">{eyebrow}</span>}
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

export default Reveal;
