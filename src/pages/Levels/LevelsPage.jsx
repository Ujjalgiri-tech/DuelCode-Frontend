import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Sparkles, Target,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { moduleService } from "../../services/moduleService";
import { unwrap } from "../../services/api";
import { ModuleCard } from "../../components/learning/ModuleCard";
import "./Modules.css";

/**
 * Level page - independent learning modules.
 * Every card and every count comes from GET /api/modules/overview, which reads
 * the active question bank and the signed-in user's own accepted submissions.
 */
export default function LevelsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cards, setCards] = useState([]);

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await moduleService.overview();
      const data = unwrap(res);
      setCards(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.message || "Could not load learning modules. Please try again.");
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const userId = user?.id;
  const userEmail = user?.email;
  useEffect(() => {
    if (!userId && !userEmail) return;
    loadCards();
  }, [userId, userEmail, loadCards]);

  const totalQuestions = cards.reduce((sum, c) => sum + (Number(c.totalQuestions) || 0), 0);
  const totalSolved = cards.reduce((sum, c) => sum + (Number(c.solvedCount) || 0), 0);
  const overallPct = totalQuestions > 0 ? Math.round((totalSolved / totalQuestions) * 100) : 0;

  return (
    <div className="dc-modules-page">
      <div>
        <Link to="/dashboard" className="dc-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to Dashboard
        </Link>
        <div className="dc-modules-head" style={{ marginTop: 12 }}>
          <div>
            <span className="dc-modules-eyebrow">
              <Sparkles size={13} aria-hidden="true" /> DuelCode Learning Modules
            </span>
            <h1 className="dc-modules-title">Choose Your Next Module</h1>
            <p className="dc-modules-subtitle">
              Each topic is its own focused module with Easy, Medium and Hard challenges.
              Open a module and DuelCode AI will assign your first question and guide you sequentially.
            </p>
          </div>
          {!loading && !error && cards.length > 0 && (
            <div className="dc-modules-summary" aria-label="Your overall module progress">
              <span className="dc-summary-pill">
                <BookOpen size={15} aria-hidden="true" /> <strong>{cards.length}</strong> modules
              </span>
              <span className="dc-summary-pill">
                <CheckCircle2 size={15} aria-hidden="true" /> <strong>{totalSolved}</strong> solved
              </span>
              <span className="dc-summary-pill">
                <Target size={15} aria-hidden="true" /> <strong>{overallPct}%</strong> complete
              </span>
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div className="dc-modules-loading" aria-busy="true" aria-label="Loading modules">
          {[0, 1, 2, 3].map((n) => <div key={n} className="dc-module-skeleton" />)}
        </div>
      )}

      {!loading && error && (
        <div className="dc-modules-error" role="alert">
          <span>{error}</span>
          <button type="button" className="dc-module-btn dc-module-btn--outline" onClick={loadCards}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && cards.length === 0 && (
        <div className="dc-modules-error" role="status">
          <span>No learning modules are available yet. Please check back soon.</span>
        </div>
      )}

      {!loading && !error && cards.length > 0 && (
        <div className="dc-modules-grid">
          {cards.map((card, index) => (
            <ModuleCard key={card.id} card={card} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}
