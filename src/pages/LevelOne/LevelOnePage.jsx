import { Link } from "react-router-dom";
import PracticePage from "../Practice/PracticePage";
import { LandingNavbar } from "../../components/landing/LandingNavbar";
import "../../styles/landing.css";

/**
 * Public Level 1 workspace. Reuses the exact PracticePage (Monaco editor,
 * language selector, Run/Submit, execution panel). Guests can code and run;
 * official submit opens auth and preserves the draft.
 */
export default function LevelOnePage() {
  return (
    <div className="dc-site dc-level1-page">
      <LandingNavbar />
      <main className="dc-level1-main">
        <div className="dc-level1-banner">
          <div>
            <span className="dc-eyebrow">Level 1 · Coding Initiation</span>
            <h1>Your first coding level</h1>
          </div>
          <p>
            Read the problem, pick a language and run sample code without an account. Sign in or register
            to submit officially. Your code and language are saved automatically.
          </p>
        </div>
        <PracticePage levelOne />
        <div className="dc-level1-foot">
          <Link to="/">← Back to landing page</Link>
          <Link to="/challenge">Explore Challenge Arena →</Link>
        </div>
      </main>
    </div>
  );
}
