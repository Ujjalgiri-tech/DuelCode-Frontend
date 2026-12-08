import { useState, useEffect, useCallback } from "react";
import { adminService } from "../../services/adminService";
import { unwrapPage } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { Badge } from "../../components/common/Badge";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { formatDateTime } from "../../utils/helpers";
import { Swords, Plus } from "lucide-react";

export default function AdminChallengesPage() {
  const [loading, setLoading] = useState(true);
  const [contests, setContests] = useState([]);
  const [problems, setProblems] = useState([]);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({ title: "", description: "", startTime: "", endTime: "", problemIds: [] });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.listContests({ page: 0, size: 100 });
      setContests(unwrapPage(res).content || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let cancelled = false;
    adminService.listQuestions({ page: 0, size: 200, sort: "id,asc" }).then((res) => { if (!cancelled) setProblems(unwrapPage(res).content || []); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true); setFormError("");
    try {
      await adminService.createContest({
        title: form.title.trim(),
        description: form.description,
        startTime: form.startTime,
        endTime: form.endTime,
        problemIds: form.problemIds,
      });
      setCreating(false);
      setForm({ title: "", description: "", startTime: "", endTime: "", problemIds: [] });
      await load();
    } catch (e2) { setFormError(e2.message || "Could not create contest."); }
    finally { setSaving(false); }
  }

  if (loading) return <Loading message="Loading challenges..." />;

  const statusOf = (c) => c.effectiveStatus || c.status;
  const active = contests.filter((c) => statusOf(c) === "RUNNING");
  const upcoming = contests.filter((c) => statusOf(c) === "UPCOMING");
  const completed = contests.filter((c) => statusOf(c) === "ENDED");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-h">Contests</h1>
          <p className="text-sm text-text">Create, view active, upcoming, completed, and history. Monitor status.</p>
        </div>
        <Button onClick={() => setCreating((v) => !v)}><Plus size={16} /> New contest</Button>
      </div>

      {creating && (
        <Card className="p-4">
          <form onSubmit={handleCreate} className="space-y-3">
            <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={200} />
            <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Start time" type="datetime-local" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required />
              <Input label="End time" type="datetime-local" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required />
            </div>
            <div>
              <label className="text-sm font-medium text-text-h block mb-1">Problems</label>
              <div className="max-h-40 overflow-y-auto rounded-lg border border-border p-2 space-y-1">
                {problems.length === 0 ? <p className="text-xs text-sub">No problems available.</p> : problems.map((p) => {
                  const checked = form.problemIds.includes(p.id);
                  return (
                    <label key={p.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={checked} onChange={(e) => {
                        const list = new Set(form.problemIds);
                        if (e.target.checked) list.add(p.id); else list.delete(p.id);
                        setForm({ ...form, problemIds: [...list] });
                      }} />
                      <span className="truncate">{p.title}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            {formError && <p className="text-sm text-danger">{formError}</p>}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" type="button" onClick={() => setCreating(false)}>Cancel</Button>
              <Button type="submit" loading={saving}>Create contest</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Section title="Active contests" items={active} />
        <Section title="Upcoming" items={upcoming} />
        <Section title="Completed / history" items={completed} />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">All contests</CardTitle></CardHeader>
        <CardContent>
          {contests.length === 0 ? <EmptyState title="No contests" description="No contests created yet." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left">
                  <th className="pb-2 text-quiet font-medium">Title</th>
                  <th className="pb-2 text-quiet font-medium">Status</th>
                  <th className="pb-2 text-quiet font-medium">Participants</th>
                  <th className="pb-2 text-quiet font-medium">Time</th>
                </tr></thead>
                <tbody>
                  {contests.map((c) => {
                    const status = statusOf(c);
                    return (
                      <tr key={c.id} className="border-b border-border/50">
                        <td className="py-3 text-text-h flex items-center gap-2"><Swords size={14} /> {c.title}</td>
                        <td className="py-3"><Badge variant={status === "RUNNING" ? "running" : status === "ENDED" ? "rejected" : status === "CANCELLED" ? "rejected" : "pending"}>{status}</Badge></td>
                        <td className="py-3 text-text">{c.participantCount || 0}</td>
                        <td className="py-3 text-text text-xs">{formatDateTime(c.startTime)} → {formatDateTime(c.endTime)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Section({ title, items }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent>
        {items.length === 0 ? <EmptyState title="None" /> : (
          <div className="space-y-1">
            {items.map((c) => <div key={c.id} className="text-xs rounded p-1.5 bg-muted text-text-h truncate">{c.title}</div>)}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
