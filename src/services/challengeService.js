import { api } from "./api";

/**
 * Contests + 1v1 challenge invitations.
 * NOTE: contests on the backend are scheduled multi-problem contests, not
 * auto-paired duels; invitation accept does not create contest/problem links.
 */
export const challengeService = {
  // Contests
  list(params) { return api.get("/api/contests", params); },
  listByStatus(status, params) { return api.get("/api/contests", { ...params, status }); },
  get(id) { return api.get(`/api/contests/${id}`); },
  create(payload) { return api.post("/api/contests", payload); },          // admin
  update(id, payload) { return api.put(`/api/contests/${id}`, payload); }, // admin
  updateStatus(id, status) { return api.patch(`/api/contests/${id}/status`, null, { status }); }, // admin
  remove(id) { return api.del(`/api/contests/${id}`); },                    // admin
  register(id) { return api.post(`/api/contests/${id}/register`); },
  unregister(id) { return api.post(`/api/contests/${id}/unregister`); },

  // Challenge invitations (1v1)
  listInvitations(params) { return api.get("/api/challenges/invitations", params); },
  listSentInvitations(params) { return api.get("/api/challenges/invitations/sent", params); },
  sendInvitation(payload) { return api.post("/api/challenges/invitations", payload); }, // {inviteeId,title?}
  acceptInvitation(id) { return api.post(`/api/challenges/invitations/${id}/accept`); },
  rejectInvitation(id) { return api.post(`/api/challenges/invitations/${id}/reject`); },
  listDevelopers(params) { return api.get("/api/challenges/developers", params); },
};

export default challengeService;
