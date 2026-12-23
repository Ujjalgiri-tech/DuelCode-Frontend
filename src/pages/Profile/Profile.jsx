import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { submissionService } from "../../services/submissionService";
import { questionService } from "../../services/questionService";
import { unwrapPage } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { Avatar } from "../../components/common/Avatar";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { formatDateTime, formatDate } from "../../utils/helpers";
import { VERDICT_LABEL, VERDICT_TONE, LANGUAGE_LABEL } from "../../utils/codeMeta";
import ProfileForm from "../../components/profile/ProfileForm";
import EmailChangeSection from "../../components/profile/EmailChangeSection";

export default function ProfilePage() {
  const { user } = useAuth();

  const [subs, setSubs] = useState([]);
  const [problems, setProblems] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);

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
    ["Email status", user?.emailVerified === false ? "Not verified" : "Verified"],
    ["Member since", user?.createdAt ? formatDate(user.createdAt) : "-"],
    ["Last updated", user?.updatedAt ? formatDateTime(user.updatedAt) : "-"],
  ];

  if (!user) return <Loading message="Loading profile..." />;
  const displayName = user.fullName || user.username || "Your account";

  return (
    <div className="space-y-6">
      <div className="page-head">
        <div>
          <span className="kicker">Account</span>
          <h1>Your profile</h1>
          <p>Manage your identity, profile photo, contact details, email, and see your progress.</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <ProfileForm />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardContent className="pt-5 flex items-center gap-4">
              <Avatar src={user.profilePicture} name={displayName} size="xl" />
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-text-h truncate">{displayName}</h2>
                <p className="text-sm text-sub truncate">@{user.username}</p>
                <div className="mt-2">
                  <Badge variant={user.emailVerified === false ? "rejected" : "accepted"}>
                    {user.emailVerified === false ? "Not verified" : "Verified"}
                  </Badge>
                </div>
              </div>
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

          <EmailChangeSection />
        </div>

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
