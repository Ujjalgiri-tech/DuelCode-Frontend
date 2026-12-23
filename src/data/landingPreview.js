/**
 * Landing preview content. Level definitions mirror the backend LevelService
 * catalog and are replaced by GET /api/public/levels when available. They are
 * clearly presented as a preview, never as real user progress.
 */
export const LEVELS_PREVIEW = [
  {
    levelNumber: 1,
    title: "Coding Initiation",
    description: "Begin your journey with foundational problem solving and discover your starting level.",
    difficulty: "EASY",
    xpReward: 100,
    moduleName: "Arrays",
    previewState: "available",
  },
  {
    levelNumber: 2,
    title: "Variables and Data Types",
    description: "Work with numbers, characters and text using the right data types.",
    difficulty: "EASY",
    xpReward: 150,
    moduleName: "Strings",
    previewState: "locked",
  },
  {
    levelNumber: 3,
    title: "Conditional Logic",
    description: "Make decisions in code with comparisons and branching.",
    difficulty: "EASY",
    xpReward: 200,
    moduleName: "Searching",
    previewState: "locked",
  },
  {
    levelNumber: 4,
    title: "Loops and Iterations",
    description: "Repeat work efficiently with loops and iteration patterns.",
    difficulty: "EASY",
    xpReward: 250,
    moduleName: "Sorting",
    previewState: "locked",
  },
  {
    levelNumber: 5,
    title: "Functions and Methods",
    description: "Structure code into reusable, testable functions.",
    difficulty: "MEDIUM",
    xpReward: 300,
    moduleName: "Recursion",
    previewState: "locked",
  },
  {
    levelNumber: 6,
    title: "Arrays and Strings",
    description: "Solve problems over sequences with indexing and two-pointer techniques.",
    difficulty: "MEDIUM",
    xpReward: 350,
    moduleName: "Two Pointers",
    previewState: "locked",
  },
  {
    levelNumber: 7,
    title: "Searching and Sorting",
    description: "Find values quickly and organise data with classic algorithms.",
    difficulty: "MEDIUM",
    xpReward: 400,
    moduleName: "Sliding Window",
    previewState: "locked",
  },
  {
    levelNumber: 8,
    title: "Recursion",
    description: "Break problems into smaller instances and manage call stacks.",
    difficulty: "MEDIUM",
    xpReward: 450,
    moduleName: "Stack",
    previewState: "locked",
  },
  {
    levelNumber: 9,
    title: "Data Structures",
    description: "Use linked structures, stacks, queues, trees and graphs to model data.",
    difficulty: "HARD",
    xpReward: 500,
    moduleName: "Binary Trees",
    previewState: "locked",
  },
  {
    levelNumber: 10,
    title: "Algorithm Mastery",
    description: "Combine techniques to solve challenging optimization problems.",
    difficulty: "HARD",
    xpReward: 600,
    moduleName: "Dynamic Programming",
    previewState: "locked",
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    number: "01",
    title: "Start Your Journey",
    text: "Open Level 1 and meet your first real coding problem. No account is needed to read the task and run code.",
    icon: "rocket",
  },
  {
    number: "02",
    title: "Solve Coding Challenges",
    text: "Pick a supported language, write your approach and test it against sample inputs in a Monaco workspace.",
    icon: "code",
  },
  {
    number: "03",
    title: "Run and Improve Your Code",
    text: "Run code on the real backend sandbox. Read stdout, compiler output and execution errors, then refine your solution.",
    icon: "terminal",
  },
  {
    number: "04",
    title: "Unlock New Levels",
    text: "Sign in and submit. Accepted verdicts complete the level, award official XP and unlock the next step on your path.",
    icon: "unlock",
  },
  {
    number: "05",
    title: "Challenge Other Programmers",
    text: "Join contests and coding challenges to compare approaches, test your speed and keep improving.",
    icon: "swords",
  },
];

export const ADAPTIVE_METRICS = [
  { title: "Accuracy", text: "How often your official submissions pass all required tests.", icon: "target" },
  { title: "Problem difficulty", text: "Easy, medium and hard problems carry different skill weight.", icon: "layers" },
  { title: "Topic mastery", text: "Skill scores grow per topic such as arrays, strings or recursion.", icon: "bar-chart" },
  { title: "Execution results", text: "Verdicts, runtime and memory from real judge runs inform your profile.", icon: "activity" },
  { title: "Error patterns", text: "Repeated wrong answers, runtime errors or slow runs reveal what to practise next.", icon: "alert-triangle" },
  { title: "Improvement over time", text: "Recent attempts are compared with older results to detect progress.", icon: "trending-up" },
];

export const SKILL_DEMO = [
  { topic: "Arrays", value: 74 },
  { topic: "Strings", value: 62 },
  { topic: "Searching", value: 48 },
  { topic: "Sorting", value: 56 },
  { topic: "Recursion", value: 34 },
];

export const XP_FEATURES = [
  { title: "Official XP", text: "Awarded by the backend only after an accepted official submission.", icon: "sparkles" },
  { title: "Level unlocks", text: "Complete a level to open the next one on your personal path.", icon: "unlock" },
  { title: "Skill mastery", text: "Track accuracy, topic strength and stars for completed levels.", icon: "award" },
  { title: "Progress history", text: "Submissions, accepted problems, runtime and memory stay in your account.", icon: "history" },
];

export const LANGUAGES_PREVIEW = [
  { canonicalKey: "PYTHON", name: "Python 3" },
  { canonicalKey: "JAVA", name: "Java" },
  { canonicalKey: "C", name: "C" },
  { canonicalKey: "CPP", name: "C++" },
];
