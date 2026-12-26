import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Icon } from "../common/Icon";
import { BrandLink } from "../common/BrandLink";
import { Avatar } from "../common/Avatar";
import { LogoutPopup } from "../common/LogoutPopup";

const LEARNING_ITEMS = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { key: "levels", label: "Modules", href: "/levels", icon: "science" },
  { key: "progress", label: "My Progress", href: "/progress", icon: "trend" },
  { key: "analytics", label: "Skill Analytics", href: "/analytics", icon: "chart" },
  { key: "challenges", label: "Challenges", href: "/challenges", icon: "swords" },
  { key: "submissions", label: "Submissions", href: "/submissions", icon: "terminal" },
];

const ACCOUNT_ITEMS = [
  { key: "solved", label: "Solved", href: "/solved", icon: "check" },
  { key: "profile", label: "Profile", href: "/profile", icon: "user" },
  { key: "settings", label: "Settings", href: "/settings", icon: "gear" },
];

function SidebarLink({ item, active, onClose }) {
  return (
    <Link
      to={item.href}
      className={active ? "active" : ""}
      onClick={onClose}
      aria-current={active ? "page" : undefined}
    >
      <Icon name={item.icon} />
      <span>{item.label}</span>
    </Link>
  );
}

export function Sidebar({ mobile, onClose }) {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const displayName = user?.fullName || user?.username || "Account";
  const username = user?.username ? `@${user.username}` : (isAdmin ? "Administrator" : "Member");

  const isActive = (href) => location.pathname === href || location.pathname.startsWith(href + "/");

  return (
    <>
      <aside className={`sidebar${mobile ? " open" : ""}`} aria-label="Primary navigation">
        <div className="sidebar-head">
          <BrandLink className="brand-link" onClick={onClose} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="sidebar-close"
          >
            <Icon name="x" />
          </button>
        </div>

        <div className="sidebar-scroll">
          <nav className="sidebar-nav" aria-label="Learning navigation">
            <span className="sidebar-group-label">Workspace</span>
            {LEARNING_ITEMS.map((item) => (
              <SidebarLink key={item.key} item={item} active={isActive(item.href)} onClose={onClose} />
            ))}
          </nav>

          <nav className="sidebar-nav sidebar-nav--secondary" aria-label="Account navigation">
            <span className="sidebar-group-label">Account</span>
            {ACCOUNT_ITEMS.map((item) => (
              <SidebarLink key={item.key} item={item} active={isActive(item.href)} onClose={onClose} />
            ))}
            {isAdmin && (
              <Link
                to="/admin"
                className={isActive("/admin") ? "active" : ""}
                onClick={onClose}
                aria-current={isActive("/admin") ? "page" : undefined}
              >
                <Icon name="lock" />
                <span>Admin panel</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="sidebar-footer">
          <Link to="/profile" className="sidebar-user" title="Open profile" onClick={onClose}>
            <Avatar src={user?.profilePicture} name={displayName} size="md" />
            <div className="level-info min-w-0">
              <small>{isAdmin ? "Administrator" : "Signed in as"}</small>
              <strong className="truncate block">{displayName}</strong>
              <span className="sidebar-username truncate block">{username}</span>
            </div>
          </Link>
          <button type="button" className="logout" onClick={() => setLogoutOpen(true)}>
            <Icon name="logout" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <LogoutPopup open={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </>
  );
}

export default Sidebar;
