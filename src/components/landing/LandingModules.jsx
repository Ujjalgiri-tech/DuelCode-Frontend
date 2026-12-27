import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Reveal, SectionHeading } from "./Reveal";
import { ModuleCard } from "../learning/ModuleCard";
import "../../pages/Levels/Modules.css";
import "../../styles/landingModules.css";

/**
 * Landing-page Levels section. It uses the same module-block design as the
 * signed-in Modules page, but shows category information only. Guests get
 * real module names/counts from GET /api/public/modules; signed-in users get
 * their own progress from GET /api/modules/overview.
 */
export function LandingModules({
  modules = [],
  loading = false,
  source = "preview",
  isGuest = true,
  onGuestStart,
}) {
  const totalQuestions = modules.reduce((sum, c) => sum + (Number(c.totalQuestions) || 0), 0);

  return (
    <section id="levels" className="dc-section dc-levels-section dc-landing-modules" aria-labelledby="dc-levels-title">
      <div className="dc-container">
        <Reveal>
          <SectionHeading
            eyebrow="Learning modules"
            title="CHOOSE YOUR NEXT MODULE"
            text="Each topic is a focused learning block: Arrays, Queue, Linked List, Stack, Trees, Strings, Hash Table and more. Open a module and DuelCode AI guides your sequence one question at a time."
            id="dc-levels-title"
          />
        </Reveal>

        <Reveal className="dc-landing-modules__top" delay={0.08}>
          <span className="dc-preview-pill">
            <span className="dc-preview-dot" aria-hidden="true" />
            {source === "backend"
              ? (isGuest ? "Live DuelCode module catalog" : "Your module catalog and progress")
              : "Sample module catalog"}
          </span>
          <div className="dc-landing-modules__stats">
            <span><Sparkles size={14} aria-hidden="true" /> <strong>{modules.length}</strong> modules</span>
            {!isGuest && totalQuestions > 0 && (
              <span><strong>{totalQuestions}</strong> active questions</span>
            )}
          </div>
        </Reveal>

        {loading && (
          <div className="dc-modules-loading" aria-busy="true" aria-label="Loading modules">
            {[0, 1, 2, 3].map((n) => <div key={n} className="dc-module-skeleton" />)}
          </div>
        )}

        {!loading && modules.length > 0 && (
          <div className="dc-modules-grid">
            {modules.map((card, index) => (
              <Reveal key={card.id ?? card.name} delay={Math.min(index * 0.03, 0.24)} y={16}>
                <ModuleCard card={card} index={index} guest={isGuest} onGuestStart={onGuestStart} />
              </Reveal>
            ))}
          </div>
        )}

        {!loading && modules.length === 0 && (
          <div className="dc-modules-error" role="status">
            <span>No learning modules are available yet. Please check back soon.</span>
          </div>
        )}

        {isGuest && (
          <Reveal className="dc-landing-modules__foot" delay={0.1}>
            <Link to="/level-1" className="dc-btn dc-btn--primary dc-btn--lg">
              Try Level 1 Free <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <p>
              <strong>Preview only.</strong> Sign in to open a module, save progress and unlock the
              next AI-selected question. Level 1 is open to try without an account.
            </p>
          </Reveal>
        )}
      </div>
    </section>
  );
}

export default LandingModules;
