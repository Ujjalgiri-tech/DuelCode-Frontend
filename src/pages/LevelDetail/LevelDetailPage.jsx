import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { learningService, submissionService } from "../../services/learningService";
import { unwrap } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Icon } from "../../components/common/Icon";
import { Loading } from "../../components/common/Spinner";
import { EmptyState, Alert } from "../../components/common/EmptyState";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CodeEditor } from "../../components/editor/CodeEditor";
import { Button } from "../../components/common/Button";
import { VerdictColor } from "../../utils/helpers";

const SUPPORTED_LANGUAGES = ["C", "C++", "Java", "Python 3", "JavaScript"];

const getStatusClasses = (status) => {
  switch (status) {
    case "COMPLETED":
      return "bg-green-100 text-green-800";
    case "MASTERED":
      return "bg-gold-100 text-gold-800";
    case "AVAILABLE":
      return "bg-blue-100 text-blue-800";
    case "IN_PROGRESS":
      return "bg-purple-100 text-purple-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export default function LevelDetailPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [levelNumber, setLevelNumber] = useState(1);
  const [levelData, setLevelData] = useState(null);
  const [submissionLoading, setSubmissionLoading] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);
  const [currentCode, setCurrentCode] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("python");
  const [executionResult, setExecutionResult] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [showPasteNotice, setShowPasteNotice] = useState(false);

  // Parse level number from URL
  const params = useSearchParams();
  const parsedLevel = params.get("level") ? parseInt(params.get("level"), 10) : 1;
  setLevelNumber(parsedLevel);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    loadLevelData();
  }, [user, levelNumber]);

  async function loadLevelData() {
    setLoading(true);
    setError(null);
    setExecutionResult(null);
    setSubmissionResult(null);
    
    try {
      // Get user profile and progress
      const [profileResult, progressResult] = await Promise.allSettled([
        learningService.profile(),
        learningService.progress(),
      ]);
      
      if (profileResult.status !== "fulfilled" || progressResult.status !== "fulfilled") {
        throw new Error("Failed to load profile or progress");
      }
      
      const profile = unwrap(profileResult.value);
      const progress = unwrap(progressResult.value);
      
      // Find the level assignment for this level number
      // In a full implementation, we'd query the API for user levels
      // For now, we'll generate level data based on the profile
      
      setLevelData(generateLevelData(profile, parsedLevel));
      
    } catch (e) {
      console.error("Failed to load level data:", e);
      setError("Could not load level details. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function generateLevelData(profile, levelNumber) {
    const overallLevel = profile.overallLevel || "BEGINNER";
    const overallSkillScore = profile.overallSkillScore || 0.0;
    const assessmentCompleted = profile.assessmentCompleted || false;
    
    // Determine if this level is available/locked based on user progress
    let status = "LOCKED";
    let title = "";
    let difficulty = "EASY";
    let questionId = null;
    
    if (levelNumber === 1) {
      // Level 1 is the initial assessment
      title = "Initial Assessment - Basic Arrays";
      difficulty = "EASY";
      status = assessmentCompleted ? "COMPLETED" : "AVAILABLE";
      questionId = assessmentCompleted ? null : generateAssessmentQuestionId();
    } else {
      // Subsequent levels based on skill
      const minScoreForLevel = (levelNumber - 1) * 15;
      if (overallSkillScore >= minScoreForLevel) {
        status = "AVAILABLE";
        title = `Level ${levelNumber} - ${getTopicForLevel(levelNumber)}`;
        difficulty = levelNumber <= 3 ? "EASY" : levelNumber <= 7 ? "MEDIUM" : "HARD";
        questionId = generateQuestionId(levelNumber);
      } else {
        status = "LOCKED";
        title = `Level ${levelNumber} - Locked`;
        difficulty = "EASY";
        questionId = null;
      }
    }
    
    return {
      levelNumber,
      title,
      difficulty,
      status,
      questionId,
      overallLevel,
      overallSkillScore,
      assessmentCompleted,
    };
  }

  function getTopicForLevel(levelNumber) {
    const topics = ["Arrays", "Strings", "Dynamic Programming", "Graphs", "Trees", "Hash Tables", "Recursion"];
    return topics[(levelNumber - 1) % topics.length];
  }

  function generateAssessmentQuestionId() {
    // Generate a unique question ID for assessment
    return Math.floor(Math.random() * 1000) + 1;
  }

  function generateQuestionId(levelNumber) {
    // Generate a question ID based on level
    return levelNumber * 100 + 50;
  }

  // Handle code execution
  const handleRun = useCallback((code, language) => {
    // Send to backend for Judge0 execution
    setExecutionResult(null);
    
    fetch(`/api/code/run`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${user?.jwtToken || ''}`
      },
      body: JSON.stringify({
        sourceCode: code,
        languageId: getJudge0LanguageId(language),
        input: "",
      }),
    })
    .then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Execution failed");
      setExecutionResult(data);
    })
    .catch((err) => {
      console.error("Execution error:", err);
      setExecutionResult({
        status: "ERROR",
        message: err.message || "Execution failed",
      });
    });
  }, [user]);

  const getJudge0LanguageId = (language) => {
    const map = {
      C: 50,
      "C++": 54,
      Java: 62,
      "Python 3": 71,
      JavaScript: 63,
    };
    return map[language] || 71; // default to Python 3
  };

  // Handle code submission
  const handleSubmit = useCallback(async () => {
    if (!currentCode.trim()) {
      setSubmissionError("Please enter some code first.");
      return;
    }
    
    setSubmissionLoading(true);
    setSubmissionError(null);
    
    try {
      const result = await submissionService.submit({
        problemId: levelData?.questionId,
        sourceCode: currentCode,
        programmingLanguage: selectedLanguage,
      });
      
      const unwrapped = unwrap(result);
      setSubmissionResult(unwrapped);
      
      // Poll for final verdict
      if (unwrapped?.executionStatus !== "COMPLETED" && unwrapped?.executionStatus !== "FAILED") {
        // Poll for results
        const finalResult = await submissionService.poll(unwrapped.id);
        setSubmissionResult(unwrap(finalResult));
      }
      
      // After submission, check for level progression
      // In a full implementation, this would call the backend to update level status
      
    } catch (e) {
      console.error("Submission error:", e);
      setSubmissionError("Submission failed. Please try again.");
    } finally {
      setSubmissionLoading(false);
    }
  }, [currentCode, selectedLanguage, levelData?.questionId, submissionService]);

  // Handle language change
  const handleLanguageChange = useCallback((language) => {
    setSelectedLanguage(language);
    setCurrentCode(""); // Clear code when changing language
  }, []);

  // Handle code change (with paste restriction notice)
  const handleCodeChange = useCallback((code) => {
    setCurrentCode(code);
    // Show notice about paste restrictions during active challenges
    if (levelData?.status === "IN_PROGRESS") {
      setShowPasteNotice(true);
    }
  }, [levelData?.status]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Icon name="warning" size={64} className="text-quiet" />
        <p className="mt-4 text-text">Please log in to access level details.</p>
      </div>
    );
  }

  if (loading) return <Loading message="Loading level details..." />;

  if (error) return (
    <Alert type="error">
      <Icon name="alert-circle" size={32} />
      <p>{error}</p>
    </Alert>
  );

  // Check if level can be accessed
  const canAccessLevel = levelData && 
    (levelData.status === "AVAILABLE" || levelData.status === "IN_PROGRESS" || levelData.status === "COMPLETED" || levelData.status === "MASTERED");
  
  if (!canAccessLevel && levelData?.status === "LOCKED") {
    return (
      <div className="min-h-screen bg-code-bg p-8">
        <div className="max-w-md mx-auto text-center">
          <Icon name="lock" size={64} className="text-quiet mb-4" />
          <h2 className="text-2xl font-bold text-text-h">Level Locked</h2>
          <p className="text-sub mb-6">Complete previous levels to unlock Level {levelNumber}</p>
          <Button variant="outline" onClick={() => navigate("/levels")}>
            Go to Levels
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-code-bg">
      <div className="container mx-auto py-8 max-w-5xl">
        {/* Header */}
        <div className="mb-6">
          <Link to="/levels" className="flex items-center gap-2 text-sub mb-2">
            <Icon name="arrow-left" size={16} />
            <span>Back to Levels</span>
          </Link>
          <h1 className="text-3xl font-bold text-text-h">
            <Icon name="code" size={24} /> Level {levelData.levelNumber}
          </h1>
          <p className="text-sub">
            {levelData.title} • {levelData.difficulty} • {levelData.overallLevel}
          </p>
        </div>

        {/* Level Status Banner */}
        <div className="mb-4 rounded-xl p-3">
          {getStatusClasses(levelData.status)}
        </div>
          <div className="flex items-center gap-2">
            <Icon 
              name={
                levelData.status === "COMPLETED" ? "check-circle" :
                levelData.status === "MASTERED" ? "trophy" :
                levelData.status === "AVAILABLE" ? "play" :
                levelData.status === "IN_PROGRESS" ? "pause" : "lock"
              } 
              size={16} 
            />
            <span className="font-medium text-sub">
              {getStatusText(levelData.status)}
            </span>
          </div>
        </div>

        {/* Level Info Card */}
        <Card>
          <CardHeader>
            <CardTitle>
              <Icon name="info" size={16} /> Level Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <span className="text-sub">Level Number</span>
                <p className="font-medium text-text">{levelData.levelNumber}</p>
              </div>
              <div>
                <span className="text-sub">Difficulty</span>
                <p className="font-medium text-text">{levelData.difficulty}</p>
              </div>
              <div>
                <span className="text-sub">Learning Objective</span>
                <p className="font-medium text-sub">{getLearningObjective(levelData.levelNumber, levelData.difficulty)}</p>
              </div>
              <div>
                <span className="text-sub">XP Reward</span>
                <p className="font-medium text-text">
                  {100 + (levelData.levelNumber - 1) * 50}
                </p>
              </div>
            </div>
            
            {/* Progress indicator */}
            <div className="mt-4 p-3 rounded-xl bg-code-bg">
              <span className="text-sub">Progress</span>
              <div className="w-full bg-border rounded-full h-2">
                <div 
                  className={`h-full rounded-full transition-width ${levelData.status === "COMPLETED" ? "bg-green-500" : levelData.status === "MASTERED" ? "bg-gold-500" : levelData.status === "AVAILABLE" ? "bg-blue-500" : "bg-gray-500"}`} 
                  style={{ width: `${levelData.status === "COMPLETED" ? 100 : levelData.status === "MASTERED" ? 80 : levelData.status === "AVAILABLE" ? 60 : 30}%` }}
                />
              </div>
              <span className="text-xs text-quiet ml-2">
                {levelData.status === "COMPLETED" ? "100%" : levelData.status === "MASTERED" ? "80%" : levelData.status === "AVAILABLE" ? "60%" : "Just started"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Coding Workspace */}
        <Card>
          <CardHeader>
            <CardTitle>
              <Icon name="editor" size={16} /> Code Editor
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Paste restriction notice */}
            {showPasteNotice && levelData.status === "IN_PROGRESS" && (
              <div className="mb-3 p-3 bg-yellow-50 rounded border-yellow-200 text-yellow-700 text-xs mb-3">
                <Icon name="info" size={12} /> Paste is disabled during level challenges. Write your solution in the editor.
              </div>
            )}
            
            <CodeEditor
              value={currentCode}
              language={selectedLanguage}
              onChange={handleCodeChange}
              readOnly={levelData.status === "COMPLETED" || levelData.status === "MASTERED"}
              height="400px"
            />
            
            {/* Action buttons */}
            <div className="mt-4 flex gap-2 flex-wrap">
              {levelData.status === "LOCKED" && (
                <Button variant="disabled" size="sm">
                  <Icon name="lock" size={14} /> Locked
                </Button>
              )}
              {levelData.status === "AVAILABLE" && (
                <Button variant="primary" size="sm" onClick={() => setShowPasteNotice(true)}>
                  <Icon name="play" size={14} /> Start Level
                </Button>
              )}
              {levelData.status === "IN_PROGRESS" && (
                <>
                  <Button variant="outline" size="sm" onClick={handleSubmit}>
                    <Icon name="paper-plane" size={14} /> Submit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setCurrentCode("")}>
                    <Icon name="undo" size={14} /> Reset
                  </Button>
                  <Button variant="outline" size="sm" disabled>
                    <Icon name="play" size={14} /> Run
                  </Button>
                </>
              )}
              {levelData.status === "COMPLETED" && (
                <Button variant="success" size="sm" disabled>
                  <Icon name="trophy" size={14} /> Completed
                </Button>
              )}
              {levelData.status === "MASTERED" && (
                <Button variant="success" size="sm" disabled>
                  <Icon name="crown" size={14} /> Mastered
                </Button>
              )}
            </div>
            
            {/* Output console */}
            {executionResult && (
              <div className="mt-4 p-3 rounded border-t border-accent">
                <div className="flex items-center justify-between text-xs text-sub mb-2">
                  <span>Output</span>
                  <span>{executionResult.status || '—'}</span>
                </div>
                <pre className="text-xs code-block whitespace-pre-wrap">
                  {executionResult.stdout || 'No output'}
                </pre>
                {executionResult.stderr && (
                  <p className="mt-1 text-xs text-error">
                    {executionResult.stderr}
                  </p>
                )}
                {executionResult.compileOutput && (
                  <p className="mt-1 text-xs text-error">
                    {executionResult.compileOutput}
                  </p>
                )}
              </div>
            )}
            
            {/* Submission result */}
            {submissionResult && (
              <div className="mt-4 p-3 rounded border-t border-success">
                <div className="flex items-center justify-between text-sub text-xs mb-2">
                  <span>Verdict</span>
                  <span className={`difficulty ${verdictColor(submissionResult.verdict)}`}>
                    {submissionResult.verdict}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="block text-sub">Passed</span>
                    <span className="font-medium">{submissionResult.passedTestCases || 0}</span>
                  </div>
                  <div>
                    <span className="block text-sub">Total</span>
                    <span className="font-medium">{submissionResult.totalTestCases || 0}</span>
                  </div>
                  <div>
                    <span className="block text-sub">Time</span>
                    <span className="font-medium">{submissionResult.executionTime?.toFixed(2) || '—'}s</span>
                  </div>
                  <div>
                    <span className="block text-sub">Memory</span>
                    <span className="font-medium">{submissionResult.memoryUsed || '—'}KB</span>
                  </div>
                </div>
                <p className="mt-2 text-sub">
                  {submissionResult.compilationOutput || submissionResult.stderr || ''}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Progression info */}
        {levelData.status !== "COMPLETED" && levelData.status !== "MASTERED" && (
          <Card>
            <CardHeader>
              <CardTitle>
                <Icon name="arrow-up-right" size={16} /> Next Level
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sub mb-2">Performance on this level will determine your next challenge.</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-sub">Accuracy needed</span>
                  <p className="font-medium">>{levelData.difficulty === "EASY" ? "70%" : levelData.difficulty === "MEDIUM" ? "75%" : "80%"} </p>
                </div>
                <div>
                  <span className="text-sub">Recommended next</span>
                  <p className="font-medium">Level {levelData.levelNumber + 1} - {getTopicForLevel(levelData.levelNumber + 1)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function verdictColor(verdict) {
  const colors = {
    ACCEPTED: "bg-green-100 text-green-800",
    WRONG_ANSWER: "bg-red-100 text-red-800",
    COMPILATION_ERROR: "bg-orange-100 text-orange-800",
    RUNTIME_ERROR: "bg-red-100 text-red-800",
    TIME_LIMIT_EXCEEDED: "bg-orange-100 text-orange-800",
    MEMORY_LIMIT_EXCEEDED: "bg-orange-100 text-orange-800",
  };
  return colors[verdict] || "bg-gray-100 text-gray-800";
}