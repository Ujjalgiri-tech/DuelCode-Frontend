import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Icon } from "../common/Icon";
import { Logo } from "../common/Logo";

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { key: "levels", label: "Levels", href: "/levels", icon: "science" },
  { key: "progress", label: "My Progress", href: "/progress", icon: "trend" },
  { key: "analytics", label: "Skill Analytics", href: "/analytics", icon: "chart" },
  { key: "challenges", label: "Challenges", href: "/challenges", icon: "swords" },
  { key: "submissions", label: "Submissions", href: "/submissions", icon: "terminal" },
  { key: "settings", label: "Settings", href: "/settings", icon: "gear" },
];

export function Sidebar({ mobile, onClose }) {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();

  const displayName = user?.fullName || user?.username || "Account";

  return (
    <aside className={`sidebar${mobile ? " open" : ""}`} aria-label="Primary navigation">
      <div className="sidebar-head">
        <Link to="/dashboard" onClick={onClose} aria-label="DuelCode dashboard"><Logo /></Link>
        <button onClick={onClose} aria-label="Close navigation" className="md:hidden">
          <Icon name="x" />
        </button>
      </div>
      <nav>
        {NAV_ITEMS.map((item) => {
          const active = location.pathname === item.href || location.pathname.startsWith(item.href + "/");
          return (
            <Link key={item.key} to={item.href} className={active ? "active" : ""} onClick={onClose} aria-current={active ? "page" : undefined}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
        {isAdmin && (
          <Link to="/admin" className={location.pathname.startsWith("/admin") ? "active" : ""} onClick={onClose} aria-current={location.pathname.startsWith("/admin") ? "page" : undefined}>
            <Icon name="lock" />
            <span>Admin</span>
          </Link>
        )}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="level" title="Account">
          <span>
            <Icon name="users" />
          </span>
          <div className="min-w-0">
            <small>Signed in as</small>
            <strong className="truncate block">{displayName}</strong>
          </div>
        </div>
        <button className="logout" onClick={logout}>
          <Icon name="logout" /> Logout
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
