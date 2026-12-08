import { api } from "./api";

export const leaderboardService = {
  /** GET /api/leaderboard - overall ranking */
  overall() { return api.get("/api/leaderboard"); },
  /** GET /api/leaderboard/contest/{contestId} */
  contest(contestId) { return api.get(`/api/leaderboard/contest/${contestId}`); },
};

export default leaderboardService;
