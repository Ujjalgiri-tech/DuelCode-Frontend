import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { leaderboardService } from "../../services/leaderboardService";
import { unwrap } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Card, CardContent } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { formatDateTime } from "../../utils/helpers";
import { Avatar } from "../../components/common/Avatar";

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true); setError(null);
    try {
      const res = await leaderboardService.overall();
      const list = unwrap(res) || [];
      setEntries(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e.message || "Could not load leaderboard.");
    } finally { setLoading(false); }
  }

  const me = entries.find((e) => e.userId === user?.id);

  if (loading) return <Loading message="Loading leaderboard..." />;

  return (
    <div className="space-y-6">
      <div className="page-head">
        <div>
          <span className="kicker">Ranking</span>
          <h1>Leaderboard</h1>
          <p>Ranked by distinct problems solved. Tie-breaks: fewer accepted attempts, earliest last accepted, lower user id.</p>
        </div>
      </div>

      {me && (
        <Card><CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
          <span className="text-sm text-text-h">Your rank: <strong>#{me.rank}</strong></span>
          <span className="text-sm text-text-h"><strong>{me.score}</strong> solved</span>
          <span className="text-xs text-sub">{me.acceptedCount} accepted submissions{me.lastAcceptedAt ? ` · last accepted ${formatDateTime(me.lastAcceptedAt)}` : ""}</span>
        </CardContent></Card>
      )}

      {error ? (
        <EmptyState title="Could not load leaderboard" description={error} action={<Button variant="outline" onClick={load}>Retry</Button>} />
      ) : entries.length === 0 ? (
        <EmptyState title="No rankings yet" description="Once users solve problems, they'll appear here." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="table" style={{ overflowX: "auto" }}>
              <div className="row labels row--lead" style={{ minWidth: 640 }}><span>Rank</span><span>User</span><span>Solved</span><span>Accepted</span><span>Last accepted</span><span></span></div>
              {entries.map((e) => {
                const isMe = e.userId === user?.id;
                return (
                  <div className="row row--lead" key={e.userId} style={{ minWidth: 640, background: isMe ? "var(--muted)" : undefined }}>
                    <span><strong>#{e.rank}</strong>{e.rank <= 3 && <small>top</small>}</span>
                    <span className="flex items-center gap-2"><Avatar name={e.fullName || e.username} /><span className="flex min-w-0 flex-col"><strong>{e.username}</strong><small>{e.fullName}</small></span></span>
                    <span><strong>{e.score}</strong></span>
                    <span>{e.acceptedCount}</span>
                    <span>{e.lastAcceptedAt ? formatDateTime(e.lastAcceptedAt) : "-"}</span>
                    <span>{isMe && <BadgeInline>You</BadgeInline>}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-quiet">Contest leaderboards are available per contest inside <Link to="/challenges" className="text-accent hover:underline">Challenges</Link>.</p>
    </div>
  );
}

function BadgeInline({ children }) {
  return <span className="difficulty easy">{children}</span>;
}
