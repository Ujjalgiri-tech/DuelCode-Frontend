import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Icon } from "../common/Icon";
import { Avatar } from "../common/Avatar";
import { ThemeToggle } from "../common/ThemeToggle";
import { LogoutPopup } from "../common/LogoutPopup";
import { LogOut, Shield, Menu, X } from "lucide-react";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { key: "dashboard", label: "Dashboard", href: "/admin", icon: "dashboard" },
    ],
  },
  {
    label: "Management",
    items: [
      { key: "questions", label: "Problem bank", href: "/admin/questions", icon: "book" },
      { key: "users", label: "Users", href: "/admin/users", icon: "users" },
      { key: "challenges", label: "Contests", href: "/admin/challenges", icon: "swords" },
      { key: "modules", label: "Settings", href: "/admin/settings", icon: "gear" },
    ],
  },
];

export function AdminLayout({ children, activeKey }) {
  const { user } = useAuth();
  const [mobile, setMobile] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const navKey = activeKey === "settings" ? "modules" : activeKey;
  const displayName = user?.fullName || user?.username || "Administrator";

  return (
    <div className="admin-shell">
      {mobile && <button className="scrim admin-scrim" onClick={() => setMobile(false)} aria-label="Close navigation" />}

      <aside className={`admin-sidebar${mobile ? " is-open" : ""}`} aria-label="Admin navigation">
        <div className="admin-sidebar__head">
          <Link to="/" className="admin-brand" onClick={() => setMobile(false)} aria-label="DuelCode home">
            <span className="admin-brand__mark" aria-hidden="true">DC</span>
            <span className="admin-brand__text">
              <strong>Duel<span>Code</span></strong>
              <small>Admin console</small>
            </span>
          </Link>
          <button
            type="button"
            className="admin-sidebar__close"
            onClick={() => setMobile(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="admin-nav__group">
              <span className="sidebar-group-label">{group.label}</span>
              {group.items.map((n) => (
                <Link
                  key={n.key}
                  to={n.href}
                  onClick={() => setMobile(false)}
                  className={`admin-nav__link${navKey === n.key ? " active" : ""}`}
                  aria-current={navKey === n.key ? "page" : undefined}
                >
                  <Icon name={n.icon} size={17} />
                  <span>{n.label}</span>
                </Link>
              ))}
            </div>
          ))}

          <div className="admin-nav__group">
            <span className="sidebar-group-label">User workspace</span>
            <Link to="/dashboard" className="admin-nav__link" onClick={() => setMobile(false)}>
              <Icon name="dashboard" size={17} />
              <span>My dashboard</span>
            </Link>
          </div>
        </nav>

        <div className="admin-sidebar__footer">
          <div className="admin-user">
            <Avatar src={user?.profilePicture} name={displayName} size="md" />
            <div className="min-w-0">
              <strong className="truncate block">{displayName}</strong>
              <small className="inline-flex items-center gap-1"><Shield size={11} /> Administrator</small>
            </div>
          </div>
          <button type="button" className="logout admin-logout" onClick={() => setLogoutOpen(true)}>
            <LogOut size={16} /> <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <button
              type="button"
              className="admin-menu-btn"
              onClick={() => setMobile(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <h2>Admin panel</h2>
          </div>
          <div className="admin-topbar__right">
            <ThemeToggle />
            <span className="admin-topbar__badge"><Shield size={14} aria-hidden="true" /> Admin</span>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>

      <LogoutPopup open={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </div>
  );
}

export default AdminLayout;
