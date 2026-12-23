import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, LayoutDashboard, LogIn, Menu, X } from "lucide-react";
import { BrandLink } from "../common/BrandLink";
import { ThemeToggle } from "../common/ThemeToggle";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { jumpToTop, scrollToId } from "./scroll";

const NAV_ITEMS = [
  { id: "home", label: "Home", section: "home" },
  { id: "levels", label: "Levels", section: "levels" },
  { id: "challenge", label: "Challenge", route: "/challenge" },
  { id: "how-it-works", label: "How It Works", section: "how-it-works" },
  { id: "about", label: "About", section: "about" },
];

const SPY_SECTIONS = ["home", "levels", "how-it-works", "about"];

export function LandingNavbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const { user } = useAuth();
  const { openLogin, openRegister } = useAuthModal();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState(location.pathname === "/challenge" ? "challenge" : "home");

  const onLanding = location.pathname === "/";

  useEffect(() => {
    const onScroll = () => {
      setScrolled((typeof window !== "undefined" ? window.scrollY : 0) > 12);
      if (!onLanding) {
        setActive(location.pathname === "/challenge" ? "challenge" : "");
        return;
      }
      const probe = (typeof window !== "undefined" ? window.scrollY : 0) + 150;
      let current = "home";
      for (const id of SPY_SECTIONS) {
        if (id === "home") continue;
        const el = document.getElementById(id);
        if (el && el.offsetTop <= probe) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [onLanding, location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    if (location.pathname === "/challenge") setActive("challenge");
    else if (location.pathname === "/") {
      if (location.hash) {
        const id = location.hash.replace("#", "");
        if (SPY_SECTIONS.includes(id)) setActive(id);
      } else {
        setActive("home");
      }
    } else {
      setActive("");
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setMobileOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const handleNavClick = (event, item) => {
    setMobileOpen(false);
    if (!item.section) return; // route link handles navigation
    if (!onLanding) return; // let Link navigate to /#section; LandingPage scrolls
    event.preventDefault();
    if (item.section === "home") {
      navigate("/", { replace: false });
      jumpToTop();
      setActive("home");
      return;
    }
    navigate(`/#${item.section}`);
    scrollToId(item.section, false);
    setActive(item.section);
  };

  const sectionHref = (item) => {
    if (item.route) return item.route;
    return item.section === "home" ? "/" : `/#${item.section}`;
  };

  return (
    <header className={`dc-nav${scrolled ? " dc-nav--scrolled" : ""}`}>
      <div className="dc-nav-inner">
        <BrandLink className="dc-brand" ariaLabel="DuelCode home" />

        <nav className="dc-nav-links" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <Link
                key={item.id}
                to={sectionHref(item)}
                state={item.section === "home" && !onLanding ? { resetScroll: Date.now() } : undefined}
                className={`dc-nav-link${isActive ? " is-active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={(e) => handleNavClick(e, item)}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="dc-nav-underline"
                    className="dc-nav-underline"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 430, damping: 34 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="dc-nav-actions">
          <ThemeToggle className="dc-theme-btn" />
          {user ? (
            <Link to="/dashboard" className="dc-btn dc-btn--primary dc-btn--sm">
              <LayoutDashboard size={15} aria-hidden="true" /> Dashboard
            </Link>
          ) : (
            <>
              <button type="button" className="dc-btn dc-btn--ghost dc-btn--sm" onClick={openLogin}>
                <LogIn size={15} aria-hidden="true" /> Login
              </button>
              <button type="button" className="dc-btn dc-btn--primary dc-btn--sm" onClick={openRegister}>
                Get Started <ArrowRight size={15} aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            className="dc-menu-btn"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileOpen}
            aria-controls="dc-mobile-menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="dc-mobile-menu"
            className="dc-mobile-menu"
            aria-label="Mobile navigation"
            initial={reduce ? false : { opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, height: 0 }}
            transition={{ duration: reduce ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.id}
                to={sectionHref(item)}
                state={item.section === "home" && !onLanding ? { resetScroll: Date.now() } : undefined}
                className={`dc-mobile-link${active === item.id ? " is-active" : ""}`}
                onClick={(e) => handleNavClick(e, item)}
              >
                {item.label}
              </Link>
            ))}
            {!user && (
              <div className="dc-mobile-actions">
                <button type="button" className="dc-btn dc-btn--secondary" onClick={() => { setMobileOpen(false); openLogin(); }}>
                  Login
                </button>
                <button type="button" className="dc-btn dc-btn--primary" onClick={() => { setMobileOpen(false); openRegister(); }}>
                  Get Started
                </button>
              </div>
            )}
            {user && (
              <div className="dc-mobile-actions">
                <Link to="/dashboard" className="dc-btn dc-btn--primary" onClick={() => setMobileOpen(false)}>
                  Open Dashboard
                </Link>
              </div>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

export default LandingNavbar;
