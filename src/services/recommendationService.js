import { api } from "./api";

export const recommendationService = {
  /** GET /api/recommendations/next -> ProblemDTO | null */
  next() { return api.get("/api/recommendations/next"); },
};

export default recommendationService;
