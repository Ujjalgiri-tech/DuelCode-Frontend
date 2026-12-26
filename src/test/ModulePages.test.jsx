import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";

const {
  mockOverview, mockStartSession, mockNextQuestion,
  mockQuestionGet, mockSampleTestCases,
  mockRun, mockSubmit, mockDebug, mockLanguages,
} = vi.hoisted(() => ({
  mockOverview: vi.fn(),
  mockStartSession: vi.fn(),
  mockNextQuestion: vi.fn(),
  mockQuestionGet: vi.fn(),
  mockSampleTestCases: vi.fn(),
  mockRun: vi.fn(),
  mockSubmit: vi.fn(),
  mockDebug: vi.fn(),
  mockLanguages: vi.fn(),
}));

vi.mock("@monaco-editor/react", () => ({
  default: ({ value, onChange }) => (
    <textarea data-testid="editor" value={value} onChange={(e) => onChange?.(e.target.value)} />
  ),
  loader: { config: () => {} },
}));

vi.mock("../services/moduleService", () => ({
  moduleService: {
    overview: mockOverview,
    startSession: mockStartSession,
    session: mockStartSession,
    nextQuestion: mockNextQuestion,
  },
  default: {},
}));
vi.mock("../services/questionService", () => ({
  questionService: {
    get: mockQuestionGet,
    sampleTestCases: mockSampleTestCases,
  },
  default: {},
}));
vi.mock("../services/codeService", () => ({
  codeService: {
    languages: mockLanguages,
    executionLanguages: mockLanguages,
    run: mockRun,
    submit: mockSubmit,
    debug: mockDebug,
    guestRun: vi.fn(),
    guestDebug: vi.fn(),
    getSession: vi.fn(async () => ({ data: null })),
    syncSession: vi.fn(async () => ({ data: {} })),
  },
  default: {},
}));
vi.mock("../services/userService", () => ({
  userService: {
    preferences: vi.fn(async () => ({})),
    updatePreferences: vi.fn(async () => ({})),
  },
  default: {},
}));
vi.mock("../services/api", () => ({
  unwrap: (r) => (r && typeof r === "object" && "data" in r ? r.data ?? null : r),
  authHeaders: () => ({}),
  getUser: () => null,
  API_BASE: "http://localhost:8080",
}));
const authUser = { id: 1, email: "learner@example.com", username: "learner" };
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: authUser, isAuthenticated: true, loading: false }),
  useOptionalAuth: () => ({ user: authUser, isAuthenticated: true, loading: false }),
}));
vi.mock("../context/ThemeContext", () => ({
  useTheme: () => ({ theme: "light" }),
}));

import LevelsPage from "../pages/Levels/LevelsPage";
import ModuleDetailPage from "../pages/Levels/ModuleDetailPage";

const arraysCard = {
  id: 7, name: "Arrays", displayName: "Arrays", description: "Store and scan ordered collections.",
  icon: "layers", tone: "indigo", totalQuestions: 7, easyCount: 2, mediumCount: 3, hardCount: 2,
  solvedCount: 3, attemptedCount: 4, progressPercent: 43, overallAccuracy: 75.0,
};
const queueCard = {
  id: 8, name: "Queue", displayName: "Queue", description: "First-in, first-out processing.",
  icon: "listOrdered", tone: "sky", totalQuestions: 0, easyCount: 0, mediumCount: 0, hardCount: 0,
  solvedCount: 0, attemptedCount: 0, progressPercent: 0, overallAccuracy: null,
};

const languages = [
  { id: 71, name: "Python (3.8.1)", canonicalKey: "PYTHON" },
  { id: 62, name: "Java (OpenJDK 13.0.1)", canonicalKey: "JAVA" },
];

function makeProblem(id) {
  const titles = { 101: "Array Two Sum", 102: "Array Max", 103: "Array Rotate" };
  return {
    id,
    title: titles[id] || `Question ${id}`,
    slug: `q-${id}`,
    difficulty: id === 103 ? "MEDIUM" : "EASY",
    description: `Problem statement for ${titles[id] || id}`,
    inputFormat: "n and array",
    outputFormat: "answer",
    constraints: "1 <= n <= 100",
    supportedLanguages: ["PYTHON", "JAVA"],
    starterCode: { PYTHON: "# starter", JAVA: "class Main {}" },
    exampleList: [],
    examples: "",
  };
}

const baseSession = {
  sessionId: 11, moduleId: 7, moduleName: "Arrays", moduleDisplayName: "Arrays",
  moduleDescription: "Store and scan ordered collections.", moduleIcon: "layers", moduleTone: "indigo",
  sessionStatus: "ACTIVE", questionNumber: 1, currentProblemId: 101, title: "Array Two Sum",
  difficulty: "EASY", timeLimit: 2, memoryLimit: 256, supportedLanguages: "PYTHON,JAVA",
  currentAccepted: false, runVerified: false, canAdvance: false, moduleCompleted: false, message: null,
  engine: "python-rules", overallAccuracy: null, recentAccuracy: null, recentWindowSize: 3,
  attemptsInWindow: 0, acceptedInWindow: 0, evaluatedAttempts: 0, acceptedAttempts: 0,
  recommendedDifficulty: "EASY", difficultyBasis: "INITIAL_EASY", difficultyMetricAccuracy: null,
  slidingWindowActive: false, slidingWindowMinAttempts: 5, possibleWindows: 0,
  windowStartIndex: null, windowEndIndex: null,
  reason: "You have no evaluated attempts in Arrays yet, so DuelCode starts you with an Easy question to establish a baseline. The sliding window starts after 5 evaluated attempts.",
  totalQuestions: 7, solvedQuestions: 0,
};

const acceptedSession = {
  ...baseSession,
  currentAccepted: true, runVerified: false, canAdvance: true, evaluatedAttempts: 1, acceptedAttempts: 1,
  overallAccuracy: 100.0, recentAccuracy: 100.0, attemptsInWindow: 1, acceptedInWindow: 1,
  recommendedDifficulty: "HARD", difficultyBasis: "OVERALL_ACCURACY", difficultyMetricAccuracy: 100.0,
  solvedQuestions: 1,
  reason: "Your overall accuracy is 100.00% across 1 evaluated attempt(s), which maps to HARD difficulty. The sliding window starts after 5 evaluated attempts. Your next challenge will target HARD difficulty.",
};

const runVerifiedSession = {
  ...baseSession,
  currentAccepted: false, runVerified: true, canAdvance: true,
};

const nextSession = {
  ...baseSession,
  questionNumber: 2, currentProblemId: 102, title: "Array Max", difficulty: "EASY",
  evaluatedAttempts: 1, acceptedAttempts: 1, overallAccuracy: 100.0, recentAccuracy: 100.0,
  attemptsInWindow: 1, acceptedInWindow: 1, recommendedDifficulty: "HARD",
  difficultyBasis: "OVERALL_ACCURACY", difficultyMetricAccuracy: 100.0, solvedQuestions: 1,
};

function renderLevels() {
  return render(
    <MemoryRouter initialEntries={["/levels"]}>
      <Routes><Route path="/levels" element={<LevelsPage />} /></Routes>
    </MemoryRouter>
  );
}

function renderModule() {
  return render(
    <MemoryRouter initialEntries={["/levels/module/7"]}>
      <Routes>
        <Route path="/levels/module/:moduleId" element={<ModuleDetailPage />} />
        <Route path="/levels" element={<div data-testid="levels-route">Levels</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.scrollTo = vi.fn();
  mockQuestionGet.mockImplementation(async (pid) => ({ data: makeProblem(Number(pid)) }));
  mockSampleTestCases.mockResolvedValue({ data: [] });
  mockLanguages.mockResolvedValue({ data: languages });
  mockDebug.mockResolvedValue({ data: null });
  mockSubmit.mockResolvedValue({ data: { verdict: "WRONG_ANSWER", submissionId: 5 } });
  mockRun.mockResolvedValue({ data: { stdout: "ok", stderr: "", status: "Accepted", success: true, matchesExpectedOutput: false } });
  mockStartSession.mockResolvedValue({ data: baseSession });
  mockNextQuestion.mockResolvedValue({ data: nextSession });
});

describe("Level page — only module cards", () => {
  it("renders independent module cards and Start Learning links (no question lists)", async () => {
    mockOverview.mockResolvedValueOnce({ data: [arraysCard, queueCard] });
    renderLevels();
    expect(await screen.findByRole("heading", { name: "Choose Your Next Module" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Arrays" })).toBeInTheDocument();
    expect(screen.getByText("Total 7")).toBeInTheDocument();
    expect(screen.getByText("Easy 2")).toBeInTheDocument();
    expect(screen.getByText("Medium 3")).toBeInTheDocument();
    expect(screen.getByText("Hard 2")).toBeInTheDocument();
    expect(screen.getAllByText("43%").length).toBeGreaterThan(0);
    const start = screen.getByRole("link", { name: /Start learning Arrays module/i });
    expect(start).toHaveAttribute("href", "/levels/module/7");
    expect(start).toHaveTextContent(/Start Learning/i);
    expect(screen.getByRole("heading", { name: "Queue" })).toBeInTheDocument();
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
    expect(screen.queryByText(/Easy Questions/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Array Two Sum/i)).not.toBeInTheDocument();
  });

  it("shows a clear error and retry when modules fail to load", async () => {
    mockOverview.mockRejectedValueOnce(new Error("Backend unavailable"));
    renderLevels();
    expect(await screen.findByRole("alert")).toHaveTextContent("Backend unavailable");
    mockOverview.mockResolvedValueOnce({ data: [arraysCard] });
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Arrays" })).toBeInTheDocument();
  });
});

describe("Sequential AI learning workspace", () => {
  it("starts a session and opens only the AI-assigned current question (Test 1)", async () => {
    renderModule();
    expect(await screen.findByRole("heading", { name: /Question 1: Array Two Sum/i })).toBeInTheDocument();
    expect(mockStartSession).toHaveBeenCalledWith("7");
    expect(mockQuestionGet).toHaveBeenCalledWith(101);
    expect(mockQuestionGet).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText("Arrays").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "DuelCode AI Learning Assistant" })).toBeInTheDocument();
    expect(screen.getByText("Sliding Window status")).toBeInTheDocument();
    expect(screen.queryByText(/Easy Questions/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Medium Questions/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Hard Questions/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Array Max")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Solve Array Max/i })).not.toBeInTheDocument();
    // Next Question starts disabled with the required helper message.
    const next = screen.getByRole("button", { name: /Next Question/i });
    expect(next).toBeDisabled();
    expect(screen.getByText("Submit an accepted solution or run your code with the correct output to unlock your next challenge.")).toBeInTheDocument();
  });

  it("Run with wrong output never unlocks Next Question (Test 2)", async () => {
    renderModule();
    await screen.findByRole("heading", { name: /Question 1: Array Two Sum/i });
    const input = screen.getByLabelText("Custom input");
    fireEvent.change(input, { target: { value: "2\n1 2" } });
    await userEvent.setup().click(screen.getByRole("button", { name: /Run Code/i }));
    await waitFor(() => expect(mockRun).toHaveBeenCalled());
    expect(await screen.findByTestId("run-stdout")).toHaveTextContent("ok");
    expect(mockSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Next Question/i })).toBeDisabled();
    expect(mockNextQuestion).not.toHaveBeenCalled();
  });

  it("Run with the correct output unlocks Next Question and advances (Test 2)", async () => {
    mockStartSession.mockReset();
    mockStartSession.mockResolvedValueOnce({ data: baseSession }).mockResolvedValueOnce({ data: runVerifiedSession });
    mockRun.mockResolvedValueOnce({
      data: { stdout: "3\n", stderr: "", status: "Accepted", success: true, matchesExpectedOutput: true },
    });
    renderModule();
    await screen.findByRole("heading", { name: /Question 1: Array Two Sum/i });
    const user = userEvent.setup();
    fireEvent.change(screen.getByLabelText("Custom input"), { target: { value: "2\n1 2" } });
    await user.click(screen.getByRole("button", { name: /Run Code/i }));
    await waitFor(() => expect(mockRun).toHaveBeenCalledWith(
      expect.objectContaining({ problemId: 101, input: "2\n1 2" })
    ));
    expect(await screen.findByText("Correct output — next challenge ready")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: /Next Question/i })).not.toBeDisabled());
    expect(screen.getByText("Your next challenge is ready.")).toBeInTheDocument();
    expect(screen.queryByText("Array Max")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Next Question/i }));
    await waitFor(() => expect(mockNextQuestion).toHaveBeenCalledWith("7", 101));
    expect(await screen.findByRole("heading", { name: /Question 2: Array Max/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next Question/i })).toBeDisabled();
  });

  it("Wrong submission clears a Run unlock and keeps Next Question locked", async () => {
    mockStartSession.mockReset();
    mockStartSession.mockResolvedValueOnce({ data: baseSession })
      .mockResolvedValueOnce({ data: runVerifiedSession })
      .mockResolvedValueOnce({ data: baseSession });
    mockRun.mockResolvedValueOnce({
      data: { stdout: "3\n", stderr: "", status: "Accepted", success: true, matchesExpectedOutput: true },
    });
    mockSubmit.mockResolvedValueOnce({ data: { verdict: "WRONG_ANSWER", submissionId: 25 } });
    renderModule();
    await screen.findByRole("heading", { name: /Question 1: Array Two Sum/i });
    const user = userEvent.setup();
    fireEvent.change(screen.getByLabelText("Custom input"), { target: { value: "2\n1 2" } });
    await user.click(screen.getByRole("button", { name: /Run Code/i }));
    await waitFor(() => expect(screen.getByRole("button", { name: /Next Question/i })).not.toBeDisabled());

    await user.click(screen.getByRole("button", { name: /Submit Solution/i }));
    await waitFor(() => expect(mockSubmit).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: /Next Question/i })).toBeDisabled());
    expect(screen.getByText("Submit an accepted solution or run your code with the correct output to unlock your next challenge.")).toBeInTheDocument();
  });

  it("Wrong Answer never unlocks Next Question and allows another submit (Test 3)", async () => {
    mockSubmit.mockResolvedValueOnce({ data: { verdict: "WRONG_ANSWER", submissionId: 21 } });
    renderModule();
    await screen.findByRole("heading", { name: /Question 1: Array Two Sum/i });
    await userEvent.setup().click(screen.getByRole("button", { name: /Submit Solution/i }));
    await waitFor(() => expect(mockSubmit).toHaveBeenCalled());
    expect((await screen.findAllByText("Wrong Answer")).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Next Question/i })).toBeDisabled();
    expect(screen.getByText("Submit an accepted solution or run your code with the correct output to unlock your next challenge.")).toBeInTheDocument();
    expect(mockNextQuestion).not.toHaveBeenCalled();
  });

  it("Accepted submission unlocks Next Question; click loads the Python-selected question (Tests 4 & 5)", async () => {
    mockSubmit.mockResolvedValueOnce({ data: { verdict: "ACCEPTED", submissionId: 22 } });
    // First start (mount) -> base; second start (post-accept refresh) -> accepted.
    mockStartSession.mockReset();
    mockStartSession.mockResolvedValueOnce({ data: baseSession }).mockResolvedValueOnce({ data: acceptedSession });
    renderModule();
    await screen.findByRole("heading", { name: /Question 1: Array Two Sum/i });
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Submit Solution/i }));
    await waitFor(() => expect(mockSubmit).toHaveBeenCalledWith(expect.objectContaining({ problemId: 101 })));
    expect(await screen.findByText("Your next challenge is ready.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: /Next Question/i })).not.toBeDisabled());
    expect(screen.getByText("Accepted — next challenge ready")).toBeInTheDocument();
    // Next question title is not shown before advancing.
    expect(screen.queryByText("Array Max")).not.toBeInTheDocument();
    // Start refresh returned accepted state for the same current question.
    expect(screen.getByRole("heading", { name: /Question 1: Array Two Sum/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Next Question/i }));
    await waitFor(() => expect(mockNextQuestion).toHaveBeenCalledWith("7", 101));
    expect(await screen.findByRole("heading", { name: /Question 2: Array Max/i })).toBeInTheDocument();
    expect(mockQuestionGet).toHaveBeenLastCalledWith(102);
    expect(screen.queryByText(/Easy Questions/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next Question/i })).toBeDisabled();
    expect(screen.getByText("Submit an accepted solution or run your code with the correct output to unlock your next challenge.")).toBeInTheDocument();
  });

  it("duplicate Next Question clicks call the backend once (Test 10)", async () => {
    mockStartSession.mockResolvedValueOnce({ data: acceptedSession });
    let resolveNext;
    mockNextQuestion.mockReturnValueOnce(new Promise((resolve) => { resolveNext = resolve; }));
    renderModule();
    await screen.findByRole("heading", { name: /Question 1: Array Two Sum/i });
    const next = screen.getByRole("button", { name: /Next Question/i });
    await waitFor(() => expect(next).not.toBeDisabled());
    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);
    expect(mockNextQuestion).toHaveBeenCalledTimes(1);
    resolveNext({ data: nextSession });
    expect(await screen.findByRole("heading", { name: /Question 2: Array Max/i })).toBeInTheDocument();
    expect(mockNextQuestion).toHaveBeenCalledTimes(1);
    expect(mockNextQuestion).toHaveBeenCalledWith("7", 101);
  });

  it("refresh restores current question and accepted session state from the backend (Test 9)", async () => {
    // Simulates remounting the route after a browser refresh: backend returns the same current question,
    // accepted=true, and Next is enabled.
    mockStartSession.mockResolvedValueOnce({ data: acceptedSession });
    const first = renderModule();
    expect(await screen.findByRole("heading", { name: /Question 1: Array Two Sum/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: /Next Question/i })).not.toBeDisabled());
    first.unmount();

    mockStartSession.mockResolvedValueOnce({ data: acceptedSession });
    renderModule();
    expect(await screen.findByRole("heading", { name: /Question 1: Array Two Sum/i })).toBeInTheDocument();
    expect(screen.queryByText("Array Max")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: /Next Question/i })).not.toBeDisabled());
    expect(screen.getByText("Accepted — next challenge ready")).toBeInTheDocument();
    expect(mockQuestionGet).toHaveBeenLastCalledWith(101);
  });

  it("shows sliding-window AI metrics after five evaluated attempts (Tests 6 & 7 UI)", async () => {
    mockStartSession.mockResolvedValueOnce({
      data: {
        ...acceptedSession,
        questionNumber: 4,
        evaluatedAttempts: 5,
        acceptedAttempts: 4,
        overallAccuracy: 80.0,
        recentAccuracy: 66.67,
        attemptsInWindow: 3,
        acceptedInWindow: 2,
        windowVerdicts: ["WRONG_ANSWER", "ACCEPTED", "ACCEPTED"],
        slidingWindowActive: true,
        slidingWindowMinAttempts: 5,
        recentWindowSize: 3,
        possibleWindows: 3,
        difficultyBasis: "RECENT_SLIDING_WINDOW",
        recommendedDifficulty: "MEDIUM",
        reason: "Your recent accuracy is 66.67% over the last 3 evaluated attempt(s) in the sliding window, which maps to MEDIUM difficulty. Overall accuracy is 80.00% across 5 evaluated attempt(s).",
      },
    });
    renderModule();
    await screen.findByRole("heading", { name: /Question 4: Array Two Sum/i });
    const panel = screen.getByRole("complementary", { name: "DuelCode AI Learning Assistant" });
    expect(within(panel).getByText("80%")).toBeInTheDocument();
    expect(within(panel).getByText("66.67%")).toBeInTheDocument();
    expect(within(panel).getByText("Active · last 3 attempts (3/3)")).toBeInTheDocument();
    expect(within(panel).getByText(/Window: W · A · A · 3 possible window\(s\)/i)).toBeInTheDocument();
    expect(within(panel).getByText("Questions evaluated")).toBeInTheDocument();
    expect(within(panel).getByText("Medium")).toBeInTheDocument();
    expect(within(panel).getByText(/recent accuracy is 66\.67%/i)).toBeInTheDocument();
  });

  it("shows a completed-module state instead of an invalid Next Question", async () => {
    mockStartSession.mockResolvedValueOnce({
      data: {
        ...baseSession,
        currentProblemId: null, title: null, difficulty: null, moduleCompleted: true,
        sessionStatus: "COMPLETED", currentAccepted: false, canAdvance: false,
        solvedQuestions: 7,
        message: "You have solved every available question in Arrays.",
      },
    });
    renderModule();
    expect(await screen.findByText("You have solved every available question in Arrays.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Next Question/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Explore Another Module/i })).toBeInTheDocument();
  });
});
