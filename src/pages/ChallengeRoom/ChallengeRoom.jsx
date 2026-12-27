import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { challengeService } from "../../services/challengeService";
import { leaderboardService } from "../../services/leaderboardService";
import { submissionService } from "../../services/submissionService";
import { questionService } from "../../services/questionService";
import { codeService } from "../../services/codeService";
import { unwrap } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Badge } from "../../components/common/Badge";
import { CodeEditor } from "../../components/editor/CodeEditor";
import { Loading } from "../../components/common/Spinner";
import { difficultyColor } from "../../utils/helpers";
import { LANGUAGE_MAP, LANGUAGE_LABEL, VERDICT_LABEL, VERDICT_TONE } from "../../utils/codeMeta";
import { Swords, Clock, Send, Trophy, Users, ChevronLeft } from "lucide-react";

export default function ChallengeRoomPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [contest, setContest] = useState(null);
  const [problem, setProblem] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [myVerdict, setMyVerdict] = useState(null);
  const [error, setError] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  const [langKey, setLangKey] = useState("PYTHON");
  const [languages, setLanguages] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);

  const timerRef = useRef(null);
  const pollRef = useRef(null);
  const mountedRef = useRef(true);

  const starterFor = (key) => (problem?.starterCode && problem.starterCode[key]) || "";
  const currentCode = drafts[langKey] ?? starterFor(langKey);

  // Keep language options inside this problem's supported list.
  const supportedLangs = (() => {
    const supported = problem?.supportedLanguages?.map((s) => String(s).toUpperCase()) || null;
    const list = supported && supported.length ? languages.filter((l) => supported.includes(String(l.canonicalKey || "").toUpperCase())) : languages;
    return list.length ? list : languages;
  })();

  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; if (timerRef.current) clearInterval(timerRef.current); if (pollRef.current) clearInterval(pollRef.current); }; }, []);

  const refreshBoard = useCallback(async () => {
    try {
      const lb = unwrap(await leaderboardService.contest(id)) || [];
      if (mountedRef.current) setLeaderboard(Array.isArray(lb) ? lb : []);
    } catch { /* keep last board */ }
    try {
      const history = unwrap(await submissionService.history({ page: 0, size: 100, sort: "submittedAt,desc" }));
      const content = (history && history.content) || [];
      const mine = content.filter((s) => s.contestId === parseInt(id, 10));
      if (!mountedRef.current) return;
      setMySubmissions(mine);
      const myAccepted = mine.filter((s) => s.verdict === "ACCEPTED");
      if (myAccepted.length) setMyVerdict("ACCEPTED");
      else if (mine.length) setMyVerdict(mine[0].verdict);
    } catch { /* keep last */ }
  }, [id]);

  const updateTimer = useCallback((endTime) => {
    const end = new Date(endTime).getTime();
    const diff = Math.max(0, Math.floor((end - Date.now()) / 1000));
    if (mountedRef.current) setTimeLeft(diff);
  }, []);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const c = unwrap(await challengeService.get(id));
      if (!mountedRef.current) return;
      setContest(c);
      if (c?.problemIds?.length) {
        const p = unwrap(await questionService.get(c.problemIds[0]));
        if (mountedRef.current) setProblem(p);
      }
      if (c?.endTime) {
        updateTimer(c.endTime);
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => updateTimer(c.endTime), 1000);
      }
      await refreshBoard();
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(refreshBoard, 5000); // modest polling; backend has no realtime
    } catch (e) { if (mountedRef.current) setError(e.message || "Could not load contest."); }
    finally { if (mountedRef.current) setLoading(false); }
  }, [id, refreshBoard, updateTimer]);

  useEffect(() => { load(); }, [load]);

  // Load the legacy Judge0 language list for this challenge workspace.
  useEffect(() => {
    let cancelled = false;
    codeService.languages().then((res) => { if (!cancelled) setLanguages(unwrap(res) || []); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Keep the selected language valid for this problem.
  useEffect(() => {
    const keys = supportedLangs.map((l) => String(l.canonicalKey || "").toUpperCase()).filter(Boolean);
    if (!keys.length) return;
    if (!keys.includes(langKey)) setLangKey(keys[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem, languages, langKey]);

  const handleSubmit = async () => {
    if (!problem || !contest || submitLoading || !currentCode.trim()) return;
    setSubmitLoading(true); setSubmitError(null);
    try {
      const created = unwrap(await submissionService.submit({
        problemId: problem.id,
        sourceCode: currentCode,
        programmingLanguage: langKey,
        contestId: contest.id,
      }));
      if (created?.id) {
        await submissionService.poll(created.id, { maxAttempts: 60, intervalMs: 1000, isCancelled: () => !mountedRef.current });
      }
      await refreshBoard();
    } catch (e) { setSubmitError(e.message || "Submission failed."); }
    finally { setSubmitLoading(false); }
  };

  const fmt = (s) => {
    if (s == null) return "--";
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h > 0 ? h + ":" : ""}${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  if (loading) return <Loading message="Loading contest room..." />;
  if (error && !contest) return <EmptyState title="Could not load contest" description={error} />;

  const contestStatus = contest?.effectiveStatus || contest?.status;
  const registered = (contest?.participantIds || []).includes(user?.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Link to="/challenges" className="text-sm text-sub hover:text-accent inline-flex items-center gap-1"><ChevronLeft size={14} /> Back to challenges</Link>
        <div className="flex items-center gap-2 text-sm"><Clock size={16} className="text-accent" /> Time left: {timeLeft != null ? fmt(timeLeft) : "--"}</div>
      </div>

      {(submitError || error) && <p className="text-sm text-danger">{submitError || error}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Problem + score */}
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2"><Swords size={18} className="text-accent" /><CardTitle className="text-base">{contest?.title}</CardTitle></div>
              <p className="text-xs text-sub">Shared problems · contest clock · {contestStatus}{registered ? " · registered" : " · not registered"}</p>
            </CardHeader>
            <CardContent>
              {problem ? (
                <>
                  <div className="flex items-center gap-2 mb-3">
                    <h3 className="font-semibold text-text-h">{problem.title}</h3>
                    <Badge variant={difficultyColor(problem.difficulty)}>{problem.difficulty}</Badge>
                  </div>
                  {problem.description && <div className="text-sm text-text leading-relaxed whitespace-pre-wrap mb-3">{problem.description}</div>}
                  {problem.constraints && <div className="text-xs text-sub bg-muted rounded p-2 whitespace-pre-wrap">{problem.constraints}</div>}
                </>
              ) : <p className="text-sm text-sub">No problems linked to this contest.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Trophy size={16} /> Live score</CardTitle></CardHeader>
            <CardContent>
              <div className="mb-3"><span className="text-xs text-sub block mb-1">Your status</span><Badge variant={myVerdict ? (VERDICT_TONE[myVerdict] || "default") : "pending"}>{myVerdict ? VERDICT_LABEL[myVerdict] || myVerdict : "No submission yet"}</Badge></div>
              <div className="mb-3"><span className="text-xs text-sub block mb-1">My contest submissions</span><span className="text-sm font-semibold text-text-h">{mySubmissions.length}</span></div>
              <span className="text-xs text-sub block mb-2 flex items-center gap-1"><Users size={14} /> Leaderboard</span>
              {leaderboard.length === 0 ? <p className="text-xs text-sub">No scores yet. Be the first!</p> : (
                <div className="space-y-1">
                  {leaderboard.map((e) => (
                    <div key={e.userId} className="flex items-center justify-between text-xs rounded p-1.5 bg-muted">
                      <span className="text-text-h truncate">#{e.rank} {e.username}</span>
                      <span className="font-semibold text-accent">{e.score} solved</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Editor */}
        <div className="lg:col-span-7 space-y-4 min-w-0">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Independent editor</CardTitle>
              <select value={langKey} onChange={(e) => setLangKey(e.target.value)} className="text-sm rounded border border-border bg-bg px-2 py-1" aria-label="Language">
                {supportedLangs.length ? supportedLangs.map((l) => {
                  const key = String(l.canonicalKey || "").toUpperCase();
                  return <option key={l.id} value={key}>{LANGUAGE_LABEL[key] || l.name || key}</option>;
                }) : Object.keys(LANGUAGE_MAP).map((k) => <option key={k} value={k}>{LANGUAGE_LABEL[k]}</option>)}
              </select>
            </CardHeader>
            <CardContent className="p-0"><div className="h-[420px]"><CodeEditor value={currentCode} language={LANGUAGE_MAP[langKey] || "plaintext"} onChange={(v) => setDrafts((d) => ({ ...d, [langKey]: v }))} height="100%" /></div></CardContent>
            <CardFooter className="p-3 flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setDrafts((d) => ({ ...d, [langKey]: starterFor(langKey) }))}>Reset Code</Button>
              <Button onClick={handleSubmit} loading={submitLoading} disabled={submitLoading || !problem || !currentCode.trim()}><Send size={18} /> Submit Solution</Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, description }) {
  return <div className="p-6 text-center"><h3 className="font-semibold text-text-h">{title}</h3><p className="text-sm text-sub">{description}</p></div>;
}
