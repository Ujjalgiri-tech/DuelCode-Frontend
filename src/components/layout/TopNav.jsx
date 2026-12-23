import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Icon } from "../common/Icon";
import { ThemeToggle } from "../common/ThemeToggle";
import { Avatar } from "../common/Avatar";
import { BrandLink } from "../common/BrandLink";

export function TopNav({ onOpenMobile, pageTitle }) {
  const { user } = useAuth();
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
        <BrandLink className="topbar-brand-mobile" />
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
        <ThemeToggle />
        <Link to="/profile" className="profile" aria-label={`Open profile for ${displayName}`}>
          <Avatar src={user?.profilePicture} name={displayName} size="md" />
          <div className="profile-meta">
            <strong>{displayName}</strong>
            <small>{(user?.roles || []).includes("ROLE_ADMIN") ? "Admin" : "Member"}</small>
          </div>
        </Link>
      </div>
    </header>
  );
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
