import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { submissionService } from "../../services/submissionService";
import { questionService } from "../../services/questionService";
import { userService } from "../../services/userService";
import { unwrapPage } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { Badge } from "../../components/common/Badge";
import { Avatar } from "../../components/common/Avatar";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { Alert } from "../../components/common/EmptyState";
import { formatDateTime, formatDate } from "../../utils/helpers";
import { VERDICT_LABEL, VERDICT_TONE, LANGUAGE_LABEL } from "../../utils/codeMeta";
import { Save } from "lucide-react";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({ username: "", fullName: "", profilePicture: "" });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [subs, setSubs] = useState([]);
  const [problems, setProblems] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (user) {
      setForm({
        username: user.username || "",
        fullName: user.fullName || "",
        profilePicture: user.profilePicture || "",
      });
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingStats(true);
      try {
        const [subsRes, probsRes] = await Promise.allSettled([
          submissionService.history({ page: 0, size: 200, sort: "submittedAt,desc" }),
          questionService.list({ page: 0, size: 200, sort: "id,asc" }),
        ]);
        if (!cancelled) {
          const subsPage = subsRes.status === "fulfilled" ? unwrapPage(subsRes.value) : { content: [] };
          setSubs(subsPage.content || []);
          setProblems(probsRes.status === "fulfilled" ? (unwrapPage(probsRes.value).content || []) : []);
        }
      } finally { if (!cancelled) setLoadingStats(false); }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const accepted = subs.filter((s) => s.verdict === "ACCEPTED");
  const solvedIds = new Set(accepted.map((s) => s.problemId).filter(Boolean));
  const total = subs.length;
  const accuracy = total ? Math.round((accepted.length / total) * 100) : 0;

  const knownSolved = problems.filter((p) => solvedIds.has(p.id));
  const byDifficulty = { EASY: 0, MEDIUM: 0, HARD: 0 };
  knownSolved.forEach((p) => { if (byDifficulty[p.difficulty] != null) byDifficulty[p.difficulty]++; });

  const problemMap = new Map(problems.map((p) => [p.id, p]));
  const recent = subs.slice(0, 10);

  const accountDetails = [
    ["Role", (user?.roles || []).join(", ") || user?.role || "-"],
    ["Account status", user?.accountStatus || "-"],
    ["Member since", user?.createdAt ? formatDate(user.createdAt) : "-"],
    ["Last updated", user?.updatedAt ? formatDateTime(user.updatedAt) : "-"],
  ];

  async function saveProfile(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true); setSuccess(""); setError("");
    try {
      // backend only allows username / fullName / profilePicture
      const payload = {};
      if (form.username.trim()) payload.username = form.username.trim();
      payload.fullName = form.fullName;
      payload.profilePicture = form.profilePicture;
      await userService.updateProfile(payload);
      await refreshUser();
      setSuccess("Profile updated");
    } catch (err) {
      setError(err.message || "Could not update profile.");
    } finally { setSaving(false); }
  }

  if (!user) return <Loading message="Loading profile..." />;

  return (
    <div className="space-y-6">
      <div className="page-head">
        <div>
          <span className="kicker">Account</span>
          <h1>Your profile</h1>
          <p>Profile information, solved statistics, and recent submissions.</p>
        </div>
      </div>

      {success && <Alert type="success">{success}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Profile info + edit */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardContent className="pt-5 space-y-4">
              <div className="flex items-center gap-4">
                <Avatar src={form.profilePicture} name={form.fullName || form.username} size="lg" />
                <div className="min-w-0">
                  <h2 className="font-semibold text-text-h truncate">{user.fullName || user.username}</h2>
                  <p className="text-xs text-sub truncate">@{user.username}</p>
                  <p className="text-xs text-quiet truncate">{user.email}</p>
                </div>
              </div>
              <form onSubmit={saveProfile} className="space-y-3">
                <Input label="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} minLength={3} maxLength={100} />
                <Input label="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} maxLength={200} />
                <Input label="Profile picture URL" value={form.profilePicture} onChange={(e) => setForm({ ...form, profilePicture: e.target.value })} placeholder="https://…" />
                <Input label="Email" value={user.email || ""} disabled type="email" />
                <Button type="submit" loading={saving} className="w-full"><Save size={16} /> Save profile</Button>
              </form>
              <p className="text-xs text-quiet">Email, roles, and account status can't be changed here.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Account details</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {accountDetails.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3"><span className="text-sub">{k}</span><span className="text-text-h text-right break-all">{v}</span></div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Stats + recent */}
        <div className="lg:col-span-8 space-y-4">
          <div className="stats" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
            <article><span>✓</span><div><small>Problems solved</small><strong>{solvedIds.size}</strong><em>{problems.length ? `${Math.round((solvedIds.size / problems.length) * 100)}%` : ""}</em></div></article>
            <article><span>#</span><div><small>Total submissions</small><strong>{total}</strong><em>{accepted.length} accepted</em></div></article>
            <article><span>%</span><div><small>Accuracy</small><strong>{accuracy}%</strong><em>{accepted.length} / {total}</em></div></article>
            <article><span>★</span><div><small>Submissions on record</small><strong>{total}</strong><em>last 200 loaded</em></div></article>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">Solved by difficulty</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {loadingStats ? <p className="text-sm text-sub">Loading statistics…</p> : ["EASY", "MEDIUM", "HARD"].map((d) => {
                const label = d[0] + d.slice(1).toLowerCase();
                const n = byDifficulty[d];
                const totalD = problems.filter((p) => p.difficulty === d).length;
                return (
                  <div key={d}>
                    <div className="flex justify-between text-sm mb-1"><span className={`difficulty ${d.toLowerCase()}`}>{label}</span><span className="text-xs text-sub">{n}{totalD ? ` / ${totalD}` : ""}</span></div>
                    <div className="progress"><i style={{ width: totalD ? `${Math.round((n / totalD) * 100)}%` : "0%" }} /></div>
                  </div>
                );
              })}
              {!loadingStats && knownSolved.length === 0 && <p className="text-xs text-quiet">Solve problems to build your progress.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Recent submissions</CardTitle><Link to="/submissions" className="text-xs text-accent hover:underline">View all</Link></CardHeader>
            <CardContent className="p-0">
              {recent.length === 0 ? (
                <div className="p-4"><EmptyState title="No submissions yet" description="Submit your first solution." /></div>
              ) : (
                recent.map((s) => (
                  <Link key={s.id} to={s.problemId ? `/questions/${s.problemId}` : "/submissions"} className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border last:border-0 hover:bg-muted transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm text-text-h truncate">{problemMap.get(s.problemId)?.title || `Problem #${s.problemId}`}</p>
                      <p className="text-xs text-sub">{formatDateTime(s.submittedAt)} · {LANGUAGE_LABEL[s.programmingLanguage] || s.programmingLanguage}</p>
                    </div>
                    <Badge variant={VERDICT_TONE[s.verdict] === "accepted" ? "accepted" : VERDICT_TONE[s.verdict] === "pending" ? "pending" : "rejected"}>{VERDICT_LABEL[s.verdict] || s.verdict}</Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// end
