import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { Icon } from "../common/Icon";

export function TopNav({ onOpenMobile, pageTitle }) {
  const { user } = useAuth();
  const { toggleTheme, theme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const displayName = user?.fullName || user?.username || "Account";

  const onSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/questions?title=${encodeURIComponent(q)}` : "/questions");
  };

  return (
    <header className="topbar">
      <div>
        <button className="mobile-menu" onClick={onOpenMobile} aria-label="Open navigation">
          <Icon name="menu" />
        </button>
        <strong>{pageTitle || titleFor(location.pathname)}</strong>
      </div>
      <div>
        <form className="search" onSubmit={onSearch} role="search">
          <Icon name="search" size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search problems..."
            aria-label="Search problems"
          />
          <kbd aria-hidden="true">↵</kbd>
        </form>
        <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle color theme" title="Toggle color theme">
          <Icon name={theme === "dark" ? "sun" : "moon"} />
        </button>
        <Link to="/profile" className="profile">
          <span>
            {user?.profilePicture ? <img src={user.profilePicture} alt="" className="rounded-full w-full h-full object-cover" /> : initials(displayName)}
          </span>
          <div>
            <strong>{displayName}</strong>
            <small>{(user?.roles || []).includes("ROLE_ADMIN") ? "Admin" : "Member"}</small>
          </div>
        </Link>
      </div>
    </header>
  );
}

function initials(name) {
  return (name || "?").split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

function titleFor(path) {
  if (path.startsWith("/dashboard")) return "Dashboard";
  if (path.startsWith("/questions")) return "Problems";
  if (path.startsWith("/solved")) return "Solved";
  if (path.startsWith("/submissions")) return "Submissions";
  if (path.startsWith("/challenges")) return "Challenges";
  if (path.startsWith("/leaderboard")) return "Leaderboard";
  if (path.startsWith("/profile")) return "Profile";
  if (path.startsWith("/settings")) return "Settings";
  if (path.startsWith("/admin")) return "Admin";
  return "DuelCode";
}

export default TopNav;
