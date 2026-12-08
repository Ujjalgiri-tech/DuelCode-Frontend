import { useState, useEffect, useCallback } from "react";
import { adminService } from "../../services/adminService";
import { unwrapPage, unwrap } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { Select } from "../../components/common/Input";
import { Textarea } from "../../components/common/Input";
import { Badge } from "../../components/common/Badge";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { difficultyColor } from "../../utils/helpers";
import { Plus, Edit, Trash2, Search } from "lucide-react";

const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"];
// canonical languages supported by backend LanguageService
const LANGUAGES = [
  { key: "C", label: "C" },
  { key: "CPP", label: "C++" },
  { key: "JAVA", label: "Java" },
  { key: "PYTHON", label: "Python 3" },
  { key: "JAVASCRIPT", label: "JavaScript" },
];
const DEFAULT_SUPPORTED = LANGUAGES.map((l) => l.key);

export default function AdminQuestionsPage() {
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [modules, setModules] = useState([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.listQuestions({ page: 0, size: 100, title: search || undefined });
      setQuestions(unwrapPage(res).content || []);
    } catch (e) { console.error(e); setError(e.message); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    adminService.listModules().then((res) => { if (!cancelled) setModules(unwrap(res) || []); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const startCreate = () => {
    setEditing({
      title: "", description: "", difficulty: "EASY", constraints: "", inputFormat: "", outputFormat: "", examples: "",
      supportedLanguages: [...DEFAULT_SUPPORTED], timeLimit: 2, memoryLimit: 256, tags: "", slug: "", active: true, moduleId: null, starterCode: {},
    });
  };

  const payload = (e) => {
    const { tags, ...rest } = e;
    return {
      ...rest,
      tags: typeof tags === "string" ? tags.split(",").map((t) => t.trim()).filter(Boolean) : (tags || []),
      moduleId: e.moduleId ? Number(e.moduleId) : null,
      timeLimit: Number(e.timeLimit) > 0 ? Number(e.timeLimit) : null,
      memoryLimit: Number(e.memoryLimit) > 0 ? Number(e.memoryLimit) : null,
    };
  };

  const handleSave = async () => {
    if (saving || !editing) return;
    setSaving(true); setError(null);
    try {
      if (editing.id) await adminService.updateQuestion(editing.id, payload(editing));
      else await adminService.createQuestion(payload(editing));
      setEditing(null);
      await load();
    } catch (e) { console.error(e); setError(e.message); alert(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this question?")) return;
    try { await adminService.deleteQuestion(id); await load(); } catch (e) { console.error(e); setError(e.message); }
  };

  if (loading) return <Loading message="Loading questions..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-h">Problem bank</h1>
          <p className="text-sm text-text">Create, edit, delete problems; manage modules and test cases</p>
        </div>
        <Button onClick={startCreate}><Plus size={16} /> New question</Button>
      </div>

      <div className="flex gap-2">
        <Input placeholder="Search questions..." value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search size={18} />} />
        <Button variant="outline" onClick={load}>Apply</Button>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}

      <Card>
        <CardContent>
          {questions.length === 0 ? <EmptyState title="No questions" description="Create your first question." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-2 text-quiet font-medium">Title</th>
                    <th className="pb-2 text-quiet font-medium">Difficulty</th>
                    <th className="pb-2 text-quiet font-medium">Module</th>
                    <th className="pb-2 text-quiet font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((q) => (
                    <tr key={q.id} className="border-b border-border/50">
                      <td className="py-3 text-text-h">{q.title}</td>
                      <td className="py-3"><Badge variant={difficultyColor(q.difficulty)}>{q.difficulty}</Badge></td>
                      <td className="py-3 text-sub">{q.moduleName || "-"}</td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => setEditing({ ...q, tags: (q.tags || []).join(","), moduleId: q.moduleId ? String(q.moduleId) : "" })}><Edit size={14} /> Edit</Button>
                          <Button size="sm" variant="danger" onClick={() => handleDelete(q.id)}><Trash2 size={14} /> Delete</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {editing && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4" onClick={() => setEditing(null)}>
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <CardHeader><CardTitle>{editing.id ? "Edit question" : "New question"}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Input label="Title" value={editing.title || ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
              <Input label="Slug (optional, kebab-case)" value={editing.slug || ""} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} />
              <Textarea label="Description" rows={4} value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
              <div className="grid grid-cols-2 gap-4">
                <Select label="Difficulty" value={editing.difficulty || "EASY"} onChange={(e) => setEditing({ ...editing, difficulty: e.target.value })} options={DIFFICULTIES.map((d) => ({ value: d, label: d }))} />
                <Select label="Module / topic" value={editing.moduleId || ""} onChange={(e) => setEditing({ ...editing, moduleId: e.target.value || null })} placeholder="Select module" options={modules.map((m) => ({ value: String(m.id), label: m.name }))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Textarea label="Input format" rows={2} value={editing.inputFormat || ""} onChange={(e) => setEditing({ ...editing, inputFormat: e.target.value })} />
                <Textarea label="Output format" rows={2} value={editing.outputFormat || ""} onChange={(e) => setEditing({ ...editing, outputFormat: e.target.value })} />
              </div>
              <Textarea label="Constraints" rows={2} value={editing.constraints || ""} onChange={(e) => setEditing({ ...editing, constraints: e.target.value })} />
              <Textarea label="Examples" rows={3} value={editing.examples || ""} onChange={(e) => setEditing({ ...editing, examples: e.target.value })} />
              <Input label="Tags (comma-separated)" value={editing.tags || ""} onChange={(e) => setEditing({ ...editing, tags: e.target.value })} />
              <div className="grid grid-cols-2 gap-4">
                <Input label="Time limit (seconds)" type="number" value={editing.timeLimit || 2} onChange={(e) => setEditing({ ...editing, timeLimit: parseInt(e.target.value, 10) })} />
                <Input label="Memory limit (MB)" type="number" value={editing.memoryLimit || 256} onChange={(e) => setEditing({ ...editing, memoryLimit: parseInt(e.target.value, 10) })} />
              </div>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => {
                  const checked = (editing.supportedLanguages || []).includes(l.key);
                  return (
                    <label key={l.key} className={`text-xs rounded border p-1.5 cursor-pointer ${checked ? "border-accent bg-accent-bg text-accent" : "border-border"}`}>
                      <input type="checkbox" checked={checked} onChange={(e) => {
                        const list = new Set(editing.supportedLanguages || []);
                        if (e.target.checked) list.add(l.key); else list.delete(l.key);
                        setEditing({ ...editing, supportedLanguages: [...list] });
                      }} className="mr-1" />
                      {l.label}
                    </label>
                  );
                })}
              </div>
              {/* per-language starter code */}
              {(editing.supportedLanguages || []).length > 0 && (
                <details className="rounded-lg border border-border p-3">
                  <summary className="text-xs font-semibold text-text-h cursor-pointer">Starter code per language</summary>
                  <div className="space-y-3 mt-3">
                    {(editing.supportedLanguages || []).map((key) => (
                      <Textarea
                        key={key}
                        label={(LANGUAGES.find((l) => l.key === key) || {}).label || key}
                        rows={4}
                        className="font-mono text-xs"
                        value={(editing.starterCode && editing.starterCode[key]) || ""}
                        onChange={(e) => setEditing({ ...editing, starterCode: { ...(editing.starterCode || {}), [key]: e.target.value } })}
                      />
                    ))}
                  </div>
                </details>
              )}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                <Button onClick={handleSave} loading={saving}>Save</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
