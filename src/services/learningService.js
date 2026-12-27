import { api } from "./api";

/**
 * Adaptive learning API (/api/learning/**). All recommendations and
 * analytics come from the backend AdaptiveLearningService, computed from
 * real Judge0-evaluated submissions — never from client-side guesses.
 */
// Adaptive Skill Learning API Integration
export const learningService = {
  /** GET /api/learning/profile -> LearningProfileDTO (creates/recomputes server-side) */
  profile() { return api.get("/api/learning/profile"); },

  /** POST /api/learning/assessment/start -> { session, recommendation, profile } */
  startAssessment() { return api.post("/api/learning/assessment/start"); },

  // Next Question Recommendation Workflow (initial assessment)
  /** GET /api/learning/assessment/next -> RecommendationDTO | null */
  assessmentNext() { return api.get("/api/learning/assessment/next"); },

  /** POST /api/learning/assessment/submit {problemId,sourceCode,programmingLanguage} -> SubmissionDTO (PENDING, poll via submissionService) */
  assessmentSubmit(payload) { return api.post("/api/learning/assessment/submit", payload); },

  // Next Question Recommendation Workflow
  /** GET /api/learning/recommendation/next -> RecommendationDTO | null */
  nextRecommendation() { return api.get("/api/learning/recommendation/next"); },

  /** POST /api/learning/recommendation/feedback {recommendationId, action:"SKIP"} -> next RecommendationDTO */
  feedback(payload) { return api.post("/api/learning/recommendation/feedback", payload); },

  // Progress and Accuracy Calculation Integration
  /** GET /api/learning/progress -> ProgressDTO */
  progress() { return api.get("/api/learning/progress"); },

  // Topic Skill Analysis Integration
  /** GET /api/learning/topics -> TopicSkillDTO[] (all 15 topics) */
  topics() { return api.get("/api/learning/topics"); },

  /** GET /api/learning/history?limit= -> LearningAttemptDTO[] */
  history(limit = 20) { return api.get("/api/learning/history", { limit }); },

  /** GET /api/learning/session -> LearningSessionDTO | null */
  session() { return api.get("/api/learning/session"); },

  /** GET /api/learning/admin/overview (admin only) */
  adminOverview() { return api.get("/api/learning/admin/overview"); },

  // ---------- personalized level path (/api/levels/**) ----------

  /** GET /api/levels/map -> LevelMapDTO (personalized nodes + catalog content) */
  levelMap() { return api.get("/api/levels/map"); },

  /** GET /api/levels/{levelNumber} -> LevelDetailDTO */
  levelDetail(levelNumber) { return api.get(`/api/levels/${levelNumber}`); },

  /** POST /api/levels/{levelNumber}/start -> LevelDetailDTO (backend validates unlock) */
  startLevel(levelNumber) { return api.post(`/api/levels/${levelNumber}/start`); },
};

export default learningService;
