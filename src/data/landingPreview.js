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

/**
 * Fallback module blocks for the landing page when the public module catalog
 * cannot be reached. Counts stay at zero and the UI labels this as a sample.
 */
export const MODULES_PREVIEW = [
  { id: "preview-arrays", name: "Arrays", displayName: "Arrays", description: "Store, scan and transform ordered collections with indexing and prefix patterns.", icon: "layers", tone: "indigo" },
  { id: "preview-queue", name: "Queue", displayName: "Queue", description: "Model first-in, first-out processing with deques and breadth-first queues.", icon: "listOrdered", tone: "sky" },
  { id: "preview-linked-lists", name: "Linked Lists", displayName: "Linked List", description: "Connect nodes and practice pointer updates with linear traversal.", icon: "link", tone: "violet" },
  { id: "preview-trees", name: "Binary Trees", displayName: "Trees", description: "Traverse, inspect and build rooted trees with recursive and iterative methods.", icon: "gitBranch", tone: "emerald" },
  { id: "preview-strings", name: "Strings", displayName: "Strings", description: "Work with characters, substrings, palindromes and pattern operations.", icon: "type", tone: "cyan" },
  { id: "preview-hashing", name: "Hashing", displayName: "Hash Table", description: "Use maps and sets for constant-time lookups, counting and grouping.", icon: "hash", tone: "pink" },
  { id: "preview-database", name: "Database", displayName: "Database", description: "Practice querying, filtering and organizing relational data.", icon: "database", tone: "blue" },
  { id: "preview-mind-games", name: "Mind Games", displayName: "Mind Games", description: "Sharpen logic and pattern reasoning with short brain-teasing challenges.", icon: "brain", tone: "rose" },
  { id: "preview-stack", name: "Stack", displayName: "Stack", description: "Use last-in, first-out order for nesting, undo and monotonic problems.", icon: "blocks", tone: "amber" },
  { id: "preview-searching", name: "Searching", displayName: "Searching", description: "Find values and boundaries with linear scans and binary search.", icon: "search", tone: "teal" },
  { id: "preview-sorting", name: "Sorting", displayName: "Sorting", description: "Order data with comparison sorts and custom ordering logic.", icon: "arrowUpDown", tone: "orange" },
  { id: "preview-graphs", name: "Graphs", displayName: "Graphs", description: "Explore connections with BFS, DFS and shortest-path ideas.", icon: "share2", tone: "blue" },
  { id: "preview-recursion", name: "Recursion", displayName: "Recursion", description: "Break problems into smaller calls and control the call stack.", icon: "repeat", tone: "fuchsia" },
  { id: "preview-dp", name: "Dynamic Programming", displayName: "Dynamic Programming", description: "Reuse solved subproblems with memoization and tabulation.", icon: "grid2x2", tone: "purple" },
  { id: "preview-greedy", name: "Greedy Algorithms", displayName: "Greedy Algorithms", description: "Make locally best choices that hold up globally.", icon: "target", tone: "yellow" },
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
