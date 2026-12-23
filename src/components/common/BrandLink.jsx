import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthModal } from "../../context/useAuthModal";
import { jumpToTop } from "../landing/scroll";
import { Logo } from "./Logo";

/**
 * DuelCode brand link. From every page it closes any auth modal, goes to the
 * landing page, resets scroll to the top and shows the hero. It never sends a
 * signed-in user to the dashboard.
 */
export function BrandLink({ onClick, className = "brand-link", children, ariaLabel = "DuelCode home" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { closeAuthModal } = useAuthModal();

  const handleClick = (event) => {
    event.preventDefault();
    try { onClick?.(); } catch { /* ignore */ }
    closeAuthModal?.();
    if (location.pathname === "/" && !location.search && !location.hash) {
      jumpToTop();
      return;
    }
    navigate("/", { state: { resetScroll: Date.now() } });
    jumpToTop();
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => window.requestAnimationFrame(jumpToTop));
    } else {
      setTimeout(jumpToTop, 0);
    }
  };

  return (
    <Link to="/" className={className} aria-label={ariaLabel} onClick={handleClick}>
      {children || <Logo />}
    </Link>
  );
}

export default BrandLink;
