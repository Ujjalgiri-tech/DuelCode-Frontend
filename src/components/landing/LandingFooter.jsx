import { Link } from "react-router-dom";
import { ArrowUpRight, Braces } from "lucide-react";
import { BrandLink } from "../common/BrandLink";
import { useAuthModal } from "../../context/useAuthModal";

const PLATFORM_LINKS = [
  { label: "Home", to: "/" },
  { label: "Levels", to: "/#levels" },
  { label: "Practice", to: "/questions" },
  { label: "Challenge", to: "/challenge" },
  { label: "How It Works", to: "/#how-it-works" },
];

const RESOURCE_LINKS = [
  { label: "About", to: "/#about" },
  { label: "Adaptive Learning", to: "/#adaptive" },
  { label: "Code Execution", to: "/#code-execution" },
  { label: "XP & Progress", to: "/#xp" },
];

export function LandingFooter() {
  const { openLogin, openRegister } = useAuthModal();

  return (
    <footer className="dc-footer">
      <div className="dc-container">
        <div className="dc-footer-grid">
          <div className="dc-footer-brand">
            <BrandLink className="dc-brand" />
            <p>
              DuelCode is a gamified competitive programming platform. Learn through real challenges,
              run code on a live judge, unlock levels and track your growth.
            </p>
            <Link to="/level-1" className="dc-footer-cta">
              <span><Braces size={15} aria-hidden="true" /> Try Level 1 free</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="dc-footer-col">
            <strong>Platform</strong>
            {PLATFORM_LINKS.map((item) => (
              <Link key={item.label} to={item.to}>{item.label}</Link>
            ))}
          </div>

          <div className="dc-footer-col">
            <strong>Account</strong>
            <button type="button" onClick={openLogin}>Login</button>
            <button type="button" onClick={openRegister}>Register</button>
            <Link to="/dashboard">Dashboard</Link>
          </div>

          <div className="dc-footer-col">
            <strong>Resources</strong>
            {RESOURCE_LINKS.map((item) => (
              <Link key={item.label} to={item.to}>{item.label}</Link>
            ))}
          </div>

          <div className="dc-footer-col">
            <strong>Legal</strong>
            <span className="dc-footer-muted">Privacy Policy</span>
            <span className="dc-footer-muted">Terms of Use</span>
            <span className="dc-footer-note">Policy pages are not published yet.</span>
          </div>
        </div>

        <div className="dc-footer-bottom">
          <span>© 2026 DuelCode. Built for focused problem solvers.</span>
          <span className="dc-footer-badge">Real judge verdicts · Backend-defined progress</span>
        </div>
      </div>
    </footer>
  );
}

export default LandingFooter;
