# DuelCode Frontend

React 19 + Vite frontend for the DuelCode competitive programming platform. Talks to the existing Spring Boot backend; **no fake data, no Judge0 / OAuth / JWT secrets in the frontend**.

## Getting started

```bash
npm install
cp .env.example .env.local   # or .env
npm run dev                  # http://localhost:5173
```

Backend expected at `http://localhost:8080` (override with `VITE_API_URL`). The backend must allow CORS for `http://localhost:5173` (`FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `OAUTH2_SUCCESS_REDIRECT`, `OAUTH2_FAILURE_REDIRECT` on the backend).

Google sign-in uses `GET {VITE_API_URL}/oauth2/authorization/google` (rendered only as a link; backend handles OAuth2; app JWT returns to `/auth/callback?token=`, errors to `/auth/error?error=`). Google login requires backend `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`.

## Scripts

- `npm run dev` — dev server
- `npm run build` — production build
- `npm test` — vitest
- `npm run lint` — eslint

## Architecture

```
src/
  components/      reusable UI (common, layout, editor, admin)
  pages/           route pages (auth, dashboard, problems, submissions, profile, challenges, admin...)
  services/        API services (api.js axios client + feature services)
  context/         AuthContext, ThemeContext
  routes/          AppRoutes
  utils/           helpers
```

### Source-of-truth backend contract

- `ApiResponse<T> { success, status, message, data, timestamp }` envelope; `unwrap()` reads `.data`
- Canonical languages: `C`, `CPP`, `JAVA`, `PYTHON`, `JAVASCRIPT`; Judge0 numeric `languageId` from `GET /api/languages`
- Verdicts: `ACCEPTED`, `WRONG_ANSWER`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `RUNTIME_ERROR`, `COMPILATION_ERROR`, `PENDING`, `INTERNAL_ERROR`
- Execution statuses: `PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`, `INTERNAL_ERROR`
- **Run code**: `POST /api/code/run {sourceCode,languageId,input}` → stdout/stderr/compileOutput/status/time/memory
- **Submit**: `POST /api/code/submit {questionId,sourceCode,languageId}` → verdict + `passedTestCases/totalTestCases` + `executionTime` + `memoryUsed`; hidden tests and compiler output are not returned
- Async alternative: `POST /api/submissions` → `PENDING`; poll `GET /api/submissions/{id}`; terminal `executionStatus` `COMPLETED|FAILED|INTERNAL_ERROR`
- Problem bank: `GET /api/questions`, `GET /api/questions/{id}`, `GET /api/questions/{id}/testcases`; admin `/api/problems`, `/api/testcases`
- `ProblemDTO`: title/slug/description/difficulty/constraints/inputFormat/outputFormat/examples/exampleList/supportedLanguages/starterCode/tags/editorial/timeLimit/memoryLimit/module...
- Submissions: `GET /api/submissions`, `/api/submissions/solved`, `/api/submissions/{id}`; **no `problemTitle` / `compilationOutput` / per-test results returned**
- Contests `/api/contests`, challenges `/api/challenges`, leaderboard `/api/leaderboard`, modules `/api/modules`, recommendations `GET /api/recommendations/next`
- Admin `/api/admin/stats`, `/api/admin/recent-activity`, `/api/admin/modules`, `/api/users`, `/api/problems`, `/api/testcases`, `/api/contests` (role `ROLE_ADMIN`)

See the backend repo for `Judge0`, `JWT`, `Google OAuth2` configuration. This repo never reads `JUDGE0_API_KEY`, `JUDGE0_API_HOST`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, or `JUDGE0_AUTH_*`.

## Monaco

Monaco Editor v0.58 assets are served locally from `public/monaco/vs` (no CDN needed).
