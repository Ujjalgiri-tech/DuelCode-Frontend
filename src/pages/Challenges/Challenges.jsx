import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { challengeService } from "../../services/challengeService";
import { unwrapPage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Icon } from "../../components/common/Icon";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { formatDateTime } from "../../utils/helpers";

const STATUSES = ["UPCOMING", "RUNNING", "ENDED", "CANCELLED"];

export default function ChallengesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [contests, setContests] = useState([]);
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [developers, setDevelopers] = useState([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteeId, setInviteeId] = useState("");
  const [inviteTitle, setInviteTitle] = useState("Challenge");
  const [inviteError, setInviteError] = useState("");
  const [inviteSent, setInviteSent] = useState("");
  const [tab, setTab] = useState("received"); // received | sent
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState("");

  async function load() {
    setLoading(true); setError(null);
    try {
      const [cRes, iRes, sRes] = await Promise.allSettled([
        challengeService.list({ page: 0, size: 50 }),
        challengeService.listInvitations({ page: 0, size: 50 }),
        challengeService.listSentInvitations({ page: 0, size: 50 }),
      ]);
      if (cRes.status === "fulfilled") setContests(unwrapPage(cRes.value).content || []);
      else throw cRes.reason;
      if (iRes.status === "fulfilled") setReceived(unwrapPage(iRes.value).content || []);
      if (sRes.status === "fulfilled") setSent(unwrapPage(sRes.value).content || []);
    } catch (e) { setError(e.message || "Could not load challenges."); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function run(fn) {
    setActionError("");
    try { await fn(); await load(); } catch (e) { setActionError(e.message || "Action failed."); }
  }

  async function handleSendInvitation(e) {
    e.preventDefault();
    setInviteError(""); setInviteSent("");
    if (!inviteeId) { setInviteError("Pick a developer to invite."); return; }
    try {
      await challengeService.sendInvitation({ inviteeId: Number(inviteeId), title: inviteTitle.trim() || "Challenge" });
      setInviteSent("Invitation sent.");
      setInviteOpen(false);
      setInviteeId(""); setInviteTitle("Challenge");
      await load();
    } catch (e) { setInviteError(e.message || "Could not send invitation."); }
  }

  function openInviteForm() {
    setInviteOpen(true);
    setInviteError(""); setInviteSent("");
    if (developers.length === 0) {
      challengeService.listDevelopers({ page: 0, size: 100 }).then((res) => {
        const content = unwrapPage(res).content || [];
        // Only read safe profile fields; backend currently serializes raw user records.
        setDevelopers(content.filter((d) => d.id !== user?.id).map((d) => ({ id: d.id, username: d.username, fullName: d.fullName })));
      }).catch(() => {});
    }
  }

  const byStatus = useMemo(() => {
    const m = { UPCOMING: [], RUNNING: [], ENDED: [], CANCELLED: [] };
    contests.forEach((c) => { const s = c.effectiveStatus || c.status; (m[s] || (m[s] = [])).push(c); });
    return m;
  }, [contests]);

  const registeredCount = contests.filter((c) => (c.participantIds || []).includes(user?.id)).length;
  const pendingInvites = received.filter((i) => i.status === "PENDING").length;

  if (loading) return <Loading message="Loading challenges..." />;

  return (
    <>
      <div className="page-head">
        <div>
          <span className="kicker">Competitive coding</span>
          <h1>Challenges</h1>
          <p>Scheduled contests, shared problem sets, and 1v1 challenge invitations.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={openInviteForm}><Icon name="users" size={16} /> Invite a developer</Button>
        </div>
      </div>

      {/* stats */}
      <div className="challenge-stats">
        <article>
          <span><Icon name="swords" /></span>
          <div><small>Running now</small><strong>{(byStatus.RUNNING || []).length}</strong><p>{(byStatus.UPCOMING || []).length} upcoming</p></div>
          {(byStatus.RUNNING || [])[0] && <Button variant="secondary" size="sm" onClick={() => navigate(`/challenges/${(byStatus.RUNNING)[0].id}`)}>Enter</Button>}
        </article>
        <article><small>Registered contests</small><strong>{registeredCount}</strong><p>Contests you're part of</p></article>
        <article><small>Pending invitations</small><strong>{pendingInvites}</strong><p>Sent invitations: {sent.filter((i) => i.status === "PENDING").length}</p></article>
      </div>

      {(error || actionError || inviteSent) && (
        <div className="mb-4 space-y-1">
          {error && <p className="text-sm text-danger">{error}</p>}
          {actionError && <p className="text-sm text-danger">{actionError}</p>}
          {inviteSent && <p className="text-sm text-success">{inviteSent}</p>}
        </div>
      )}

      {/* send invitation */}
      {inviteOpen && (
        <section className="card mb-4 p-4">
          <h2 className="text-base font-semibold text-text-h mb-3">Send a challenge invitation</h2>
          <form onSubmit={handleSendInvitation} className="flex flex-col sm:flex-row gap-2">
            <Select
              value={inviteeId}
              onChange={(e) => setInviteeId(e.target.value)}
              options={developers.map((d) => ({ value: String(d.id), label: d.fullName ? `${d.fullName} (@${d.username})` : d.username || `User ${d.id}` }))}
              placeholder={developers.length ? "Pick a developer" : "Loading developers…"}
              className="w-full sm:w-64"
              aria-label="Invitee"
            />
            <Input value={inviteTitle} onChange={(e) => setInviteTitle(e.target.value)} placeholder="Challenge title" className="w-full sm:w-64" maxLength={50} aria-label="Challenge title" />
            <Button type="submit" variant="primary">Send</Button>
            <Button type="button" variant="ghost" onClick={() => setInviteOpen(false)}>Cancel</Button>
          </form>
          {inviteError && <p className="text-sm text-danger mt-2">{inviteError}</p>}
          <p className="text-xs text-quiet mt-2">Accepting an invitation does not auto-create a contest on this backend; a contest can link problems for registered participants.</p>
        </section>
      )}

      <div className="challenge-grid">
        {/* Contests */}
        <section className="card">
          <header><div><h2>Contests</h2><p>Scheduled problem sets</p></div><span className="online"><i /> {(byStatus.RUNNING || []).length} live</span></header>
          {contests.length === 0 ? (
            <div className="p-4"><EmptyState title="No contests" description="No contests have been scheduled." /></div>
          ) : (
            <>
              {STATUSES.flatMap((st) => (byStatus[st] || []).map((c) => {
                const registered = (c.participantIds || []).includes(user?.id);
                const status = c.effectiveStatus || c.status;
                return (
                  <div className="player" key={c.id}>
                    <span className="avatar">{(c.title || "C").slice(0, 2).toUpperCase()}</span>
                    <div>
                      <strong>{c.title}</strong>
                      <small>{c.participantCount || 0} participants · {formatDateTime(c.startTime)} → {formatDateTime(c.endTime)} · {status}</small>
                      {c.description && <small className="block truncate">{c.description}</small>}
                    </div>
                    {status === "RUNNING" ? (
                      <Button variant="secondary" size="sm" onClick={() => navigate(`/challenges/${c.id}`)}>Enter</Button>
                    ) : registered ? (
                      <Button variant="outline" size="sm" onClick={() => run(() => challengeService.unregister(c.id))} disabled={status === "ENDED" || status === "CANCELLED"}>Unregister</Button>
                    ) : (
                      <Button variant="secondary" size="sm" onClick={() => run(() => challengeService.register(c.id))} disabled={status === "ENDED" || status === "CANCELLED"}>Register</Button>
                    )}
                  </div>
                );
              }))}
            </>
          )}
        </section>

        {/* Invitations */}
        <section className="card invites">
          <header>
            <div><h2>Invitations</h2><p>1v1 challenges</p></div>
            <div className="flex gap-2 text-xs">
              <button className={tab === "received" ? "text-accent" : "text-sub"} onClick={() => setTab("received")}>Received ({received.length})</button>
              <button className={tab === "sent" ? "text-accent" : "text-sub"} onClick={() => setTab("sent")}>Sent ({sent.length})</button>
            </div>
          </header>
          {(tab === "received" ? received : sent).length === 0 ? (
            <div className="p-4"><EmptyState title="No invitations" description={tab === "received" ? "When a developer invites you, it appears here." : "Invitations you send will appear here."} /></div>
          ) : (
            (tab === "received" ? received : sent).map((inv) => {
              const other = tab === "received" ? inv.inviter : inv.invitee;
              return (
                <div className="invite" key={inv.id}>
                  <div>
                    <span className="avatar cyan">{(other?.username || "?").slice(0, 2).toUpperCase()}</span>
                    <span><strong>{inv.title || "Challenge"}</strong><small>{tab === "received" ? "from " : "to "}{other?.username || other?.fullName || "a developer"} · {formatDateTime(inv.createdAt)}</small></span>
                  </div>
                  <p>{inv.status || "PENDING"}</p>
                  {tab === "received" && inv.status === "PENDING" && (
                    <div>
                      <Button variant="ghost" size="sm" onClick={() => run(() => challengeService.rejectInvitation(inv.id))}>Decline</Button>
                      <Button variant="primary" size="sm" onClick={() => run(() => challengeService.acceptInvitation(inv.id))}>Accept</Button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>
      </div>
    </>
  );
}

function Select({ value, onChange, options = [], placeholder, className, ...props }) {
  return (
    <select value={value ?? ""} onChange={onChange} className={`flex h-10 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text-h focus:outline-none ${className || ""}`} {...props}>
      {placeholder && <option value="" disabled>{placeholder}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
