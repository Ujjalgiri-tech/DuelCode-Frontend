import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { Button } from "../common/Button";
import { Icon } from "../common/Icon";
import { Moon, Sun, LogOut, Shield, Menu, X } from "lucide-react";

const NAV = [
  { key: "dashboard", label: "Dashboard", href: "/admin", icon: "dashboard" },
  { key: "questions", label: "Problem bank", href: "/admin/questions", icon: "book" },
  { key: "users", label: "Users", href: "/admin/users", icon: "users" },
  { key: "challenges", label: "Contests", href: "/admin/challenges", icon: "swords" },
  { key: "modules", label: "Settings", href: "/admin/settings", icon: "gear" },
  // Routes kept for honesty but unsupported backend features:
  // advertisement / revenue / settings placeholders are reachable via URL only when linked.
];

export function AdminLayout({ children, activeKey }) {
  const { logout } = useAuth();
  const { toggleTheme, theme } = useTheme();
  const [mobile, setMobile] = useState(false);

  const navKey = activeKey === "settings" ? "modules" : activeKey;

  return (
    <div className="min-h-screen bg-bg flex">
      {mobile && <button className="scrim md:hidden" onClick={() => setMobile(false)} aria-label="Close navigation" />}
      <aside className={`fixed left-0 top-0 h-screen border-r border-border bg-bg w-64 z-20 flex flex-col transition-transform ${mobile ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}>
        <div className="flex h-16 items-center gap-2 px-6 border-b border-border justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center text-white font-bold">DC</div>
            <div className="flex flex-col">
              <span className="font-bold text-text-h tracking-tighter">Duel<span className="text-accent">Code</span></span>
              <span className="text-[10px] uppercase tracking-wider text-sub">Admin</span>
            </div>
          </div>
          <button className="md:hidden" onClick={() => setMobile(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto" aria-label="Admin navigation">
          {NAV.map((n) => (
            <Link key={n.key} to={n.href} onClick={() => setMobile(false)} className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${navKey === n.key ? "bg-accent-bg text-accent" : "text-text hover:bg-muted hover:text-accent"}`}>
              <Icon name={n.icon} size={16} /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-border flex flex-col gap-2">
          <Button variant="ghost" size="sm" onClick={() => toggleTheme()} className="justify-start gap-2">
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />} Toggle theme
          </Button>
          <Button variant="outline" size="sm" onClick={logout} className="w-full gap-2"><LogOut size={16} /> Logout</Button>
        </div>
      </aside>
      <div className="md:ml-64 flex-1 min-w-0">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-bg/95 backdrop-blur px-4 md:px-6">
          <div className="flex items-center gap-3"><button className="md:hidden" onClick={() => setMobile(true)} aria-label="Open navigation"><Menu size={18} /></button><h2 className="text-base font-semibold text-text-h">Admin panel</h2></div>
          <Shield size={16} className="text-accent" aria-hidden="true" />
        </header>
        <main className="mx-auto max-w-7xl px-4 md:px-6 py-6">{children}</main>
      </div>
    </div>
  );
}

export default AdminLayout;
