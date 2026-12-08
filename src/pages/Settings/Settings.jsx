import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { authService } from "../../services/authService";
import { userService } from "../../services/userService";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { Select } from "../../components/common/Input";
import { Badge } from "../../components/common/Badge";
import { Avatar } from "../../components/common/Avatar";
import { Alert } from "../../components/common/EmptyState";
import { User, Moon, Sun, Code2, Bell, Shield, Save } from "lucide-react";

// canonical languages supported by backend (C, CPP, JAVA, PYTHON, JAVASCRIPT)
const LANGUAGES = [
  { value: "PYTHON", label: "Python 3" },
  { value: "JAVA", label: "Java" },
  { value: "CPP", label: "C++" },
  { value: "C", label: "C" },
  { value: "JAVASCRIPT", label: "JavaScript" },
];

const TABS = [
  { key: "profile", label: "Profile", icon: User },
  { key: "appearance", label: "Appearance", icon: Moon },
  { key: "editor", label: "Editor", icon: Code2 },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "security", label: "Security", icon: Shield },
];

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const [active, setActive] = useState("profile");
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({ fullName: "", username: "", profilePicture: "" });
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [prefs, setPrefs] = useState({ defaultLanguage: "PYTHON", editorFontSize: 14, editorTheme: "system", profileVisibility: "public" });
  const [notif, setNotif] = useState({ emailNotifications: true, challengeNotifications: true, submissionNotifications: true, newsletter: false });

  useEffect(() => {
    if (user) {
      setProfile({ fullName: user.fullName || "", username: user.username || "", profilePicture: user.profilePicture || "" });
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    userService.preferences().then((d) => {
      if (cancelled || !d) return;
      const lang = (d.defaultLanguage || "python").toUpperCase().replace(/[^A-Z]/g, "");
      const alias = { PYTHON3: "PYTHON", CPLUSPLUS: "CPP", CXX: "CPP", JS: "JAVASCRIPT", NODE: "JAVASCRIPT" };
      const canon = LANGUAGES.some((l) => l.value === lang) ? lang : (alias[lang] || (lang === "PYTHON" ? "PYTHON" : "PYTHON"));
      setPrefs({
        defaultLanguage: canon,
        editorFontSize: d.editorFontSize || 14,
        editorTheme: d.editorTheme || "system",
        profileVisibility: d.profileVisibility || "public",
      });
      setNotif({
        emailNotifications: d.emailNotifications ?? true,
        challengeNotifications: d.challengeNotifications ?? true,
        submissionNotifications: d.submissionNotifications ?? true,
        newsletter: d.newsletter ?? false,
      });
      if (d.theme === "light" || d.theme === "dark") setTheme(d.theme);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [setTheme]);

  const clearMsgs = () => { setSuccess(""); setError(""); };

  const saveProfile = async () => {
    setLoading(true); clearMsgs();
    try {
      await authService.updateProfile(profile);
      await refreshUser();
      setSuccess("Profile updated");
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  const savePrefs = async (patch, okMsg = "Preferences saved") => {
    setLoading(true); clearMsgs();
    try { await userService.updatePreferences(patch); setSuccess(okMsg); } catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-h">Settings</h1>
        <p className="text-sm text-text">Manage your account and preferences</p>
      </div>

      {success && <Alert type="success">{success}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 space-y-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => { setActive(t.key); clearMsgs(); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors text-left ${active === t.key ? "bg-accent-bg text-accent" : "text-text hover:bg-muted hover:text-accent"}`}
              >
                <Icon size={18} /> {t.label}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-9 space-y-4">
          {/* ---------- Profile ---------- */}
          {active === "profile" && (
            <Card>
              <CardHeader><CardTitle>Profile information</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <Avatar src={profile.profilePicture} name={profile.fullName || profile.username} size="lg" />
                  <div className="flex-1">
                    <label className="text-sm font-medium text-text-h block mb-1">Profile photo URL</label>
                    <Input value={profile.profilePicture} onChange={(e) => setProfile({ ...profile, profilePicture: e.target.value })} placeholder="https://example.com/photo.jpg" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="Full name" value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} maxLength={200} />
                  <Input label="Username" value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value })} minLength={3} maxLength={100} />
                </div>
                <Input label="Email" value={user?.email || ""} disabled type="email" />
                <p className="text-xs text-quiet">Only username, full name, and profile picture can be changed. Email, roles, and status are read-only.</p>
                <Button onClick={saveProfile} loading={loading}><Save size={16} /> Save profile</Button>
              </CardContent>
            </Card>
          )}

          {/* ---------- Appearance ---------- */}
          {active === "appearance" && (
            <Card>
              <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <label className="text-sm font-medium text-text-h block mb-2">Theme</label>
                <div className="flex gap-3">
                  {[{ key: "dark", label: "Dark", icon: Moon }, { key: "light", label: "Light", icon: Sun }].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.key}
                        onClick={() => { setTheme(t.key); savePrefs({ theme: t.key }); }}
                        className={`flex-1 flex items-center justify-center gap-2 rounded-lg border p-3 transition-colors ${theme === t.key ? "border-accent bg-accent-bg text-accent" : "border-border hover:bg-muted"}`}
                      >
                        <Icon size={18} /> {t.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-quiet">DuelCode is designed dark-first; your choice persists locally and in preferences.</p>
              </CardContent>
            </Card>
          )}

          {/* ---------- Editor ---------- */}
          {active === "editor" && (
            <Card>
              <CardHeader><CardTitle>Editor preferences</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Select label="Default programming language" value={prefs.defaultLanguage} onChange={(e) => setPrefs({ ...prefs, defaultLanguage: e.target.value })} options={LANGUAGES} />
                <div>
                  <label className="text-sm font-medium text-text-h block mb-2">Editor font size</label>
                  <Input type="number" min={10} max={24} value={prefs.editorFontSize} onChange={(e) => setPrefs({ ...prefs, editorFontSize: parseInt(e.target.value, 10) || 14 })} />
                </div>
                <Select label="Editor theme" value={prefs.editorTheme} onChange={(e) => setPrefs({ ...prefs, editorTheme: e.target.value })} options={[{ value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
                <Button onClick={() => savePrefs(prefs)} loading={loading}><Save size={16} /> Save preferences</Button>
              </CardContent>
            </Card>
          )}

          {/* ---------- Notifications ---------- */}
          {active === "notifications" && (
            <Card>
              <CardHeader><CardTitle>Notifications</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {[
                  { key: "emailNotifications", label: "Email notifications" },
                  { key: "challengeNotifications", label: "Challenge invitations" },
                  { key: "submissionNotifications", label: "Submission results" },
                  { key: "newsletter", label: "Newsletter" },
                ].map((n) => (
                  <label key={n.key} className="flex items-center justify-between rounded-lg border border-border p-3 cursor-pointer">
                    <span className="text-sm text-text-h">{n.label}</span>
                    <input type="checkbox" checked={!!notif[n.key]} onChange={(e) => setNotif({ ...notif, [n.key]: e.target.checked })} className="rounded border-border" />
                  </label>
                ))}
                <Button onClick={() => savePrefs(notif, "Notifications saved")} loading={loading}><Save size={16} /> Save notifications</Button>
                <p className="text-xs text-quiet">Preferences are stored server-side; actual notification delivery depends on backend integrations.</p>
              </CardContent>
            </Card>
          )}

          {/* ---------- Security ---------- */}
          {active === "security" && (
            <Card>
              <CardHeader><CardTitle>Privacy &amp; security</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-sub">Your session uses a signed application token. No password reset, password change, or email change endpoints exist on this backend.</p>
                <div className="border-t border-border pt-4 space-y-2">
                  <h3 className="text-sm font-semibold text-text-h">Account</h3>
                  <div className="flex items-center gap-2"><Badge variant="accepted">{user?.accountStatus || "ACTIVE"}</Badge></div>
                  <p className="text-xs text-sub">Roles: {(user?.roles || []).join(", ") || user?.role || "-"}</p>
                </div>
                {/* profile visibility preference */}
                <Select
                  label="Profile visibility preference"
                  value={prefs.profileVisibility || "public"}
                  onChange={(e) => { setPrefs({ ...prefs, profileVisibility: e.target.value }); savePrefs({ profileVisibility: e.target.value }); }}
                  options={[{ value: "public", label: "Public" }, { value: "private", label: "Private" }]}
                />
                <p className="text-xs text-quiet">Stored preference only; backend does not enforce profile visibility on GET /api/users/{'{'}id{'}'}.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
