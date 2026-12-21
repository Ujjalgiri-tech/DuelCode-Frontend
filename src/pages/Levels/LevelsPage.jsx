import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { learningService } from "../../services/learningService";
import { unwrap } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Icon } from "../../components/common/Icon";
import { Loading } from "../../components/common/Spinner";
import { EmptyState, Alert } from "../../components/common/EmptyState";
import { useNavigate, useSearchParams } from "react-router-dom";

const LEVEL_SIZES = {
  1: "120px",
  2: "140px",
  3: "160px",
  4: "180px",
  5: "200px",
  6: "220px",
  7: "240px",
  8: "260px",
  9: "280px",
  10: "300px"
};

/**
 * Levels page - displays the gamified level progression map.
 * Inspired by Candy Crush and Duolingo progression paths, with original DuelCode design.
 */
export default function LevelsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [levelMap, setLevelMap] = useState(null);
  const [currentLevel, setCurrentLevel] = useState(null);

  useEffect(() => {
    (async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const results = await Promise.allSettled([
          learningService.profile(),
          learningService.progress(),
        ]);
        
        if (results[0].status === "fulfilled") {
          setLevelMap(mapFromProfile(unwrap(results[0].value)));
        }
        
        const progressResult = await learningService.progress();
        setCurrentLevel(progressResult.profile?.overallLevel || "BEGINNER");
        
      } catch (e) {
        console.error("Failed to load level map:", e);
        setError("Could not load your level map. Please try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  function mapFromProfile(profile) {
    const levels = [];
    const overallLevel = profile.overallLevel || "BEGINNER";
    const overallSkillScore = profile.overallSkillScore || 0.0;
    const assessmentCompleted = profile.assessmentCompleted || false;
    
    levels.push({
      id: 1,
      number: 1,
      difficulty: "EASY",
      status: assessmentCompleted ? "COMPLETED" : "AVAILABLE",
      title: "Initial Assessment",
      learningObjective: "Discover your coding level through foundational problems",
      xp: 100,
      stars: assessmentCompleted ? 3 : 0,
      topic: "Basics",
    });
    
    const levelCount = Math.min(10, Math.max(1, Math.round(overallSkillScore / 10)));
    
    for (let i = 2; i <= levelCount; i++) {
      const difficulty = i <= 3 ? "EASY" : i <= 7 ? "MEDIUM" : "HARD";
      
      levels.push({
        id: i,
        number: i,
        difficulty: difficulty,
        status: "LOCKED",
        title: `Level ${i} - ${getTopicForLevel(i)}`,
        learningObjective: getLearningObjective(i, difficulty),
        xp: 100 + (i - 1) * 50,
        stars: 0,
        topic: getTopicForLevel(i),
      });
    }
    
    if (assessmentCompleted) {
      levels[0].status = "MASTERED";
      levels[0].stars = 3;
    }
    
    return {
      overallLevel,
      overallSkillScore,
      assessmentCompleted,
      levels: levels,
    };
  }

  function getTopicForLevel(levelNumber) {
    const topics = ["Arrays", "Strings", "Dynamic Programming", "Graphs", "Trees", "Hash Tables", "Recursion"];
    return topics[(levelNumber - 1) % topics.length];
  }

  function getLearningObjective(levelNumber, difficulty) {
    const objectives = [
      "Master fundamental programming concepts",
      "Learn problem-solving strategies",
      "Develop efficient code optimization techniques",
      "Apply algorithms to real-world problems",
      "Build scalable solutions",
      "Master advanced data structures",
      "Prepare for technical interviews"
    ];
    return objectives[levelNumber - 1] || "Continue your coding journey";
  }

  if (loading) return <Loading message="Loading your level map..." />;

  if (error) return (
    <Alert type="error">
      <Icon name="alert-circle" size={32} />
      <p>{error}</p>
    </Alert>
  );

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Icon name="warning" size={64} className="text-quiet" />
        <p className="mt-4 text-text">Please log in to view your levels.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-code-bg">
      <div className="container mx-auto py-8">
        <div className="mb-6">
          <Link to="/dashboard" className="flex items-center gap-2 text-sub mb-2">
            <Icon name="arrow-left" size={16} />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="text-3xl font-bold text-text-h">
            <Icon name="science" size={24} /> My Levels
          </h1>
          <p className="text-sub">Your personalized coding progression path</p>
        </div>

        <div className="levels-map grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {levelMap?.levels.map((level) => (
            <div
              key={level.number}
              className={getDifficultyColor(level.difficulty) + " level-node rounded-xl p-4 transition-transform hover:shadow-lg" + (level.status === "LOCKED" ? " opacity-50 cursor-not-allowed" : "")}
              style={{ fontSize: LEVEL_SIZES[level.number] || "120px" }}
            >
              <div className="absolute top-2 left-2 flex items-center gap-1">
                <span className="text-xs font-medium text-sub">{level.number}</span>
              </div>
              
              <div className={getLevelIndicatorClasses(level.status)}/>
              
              <div className="mt-2 text-center">
                <span className={getStatusClassName(level.status)}>
                  {getStatusText(level.status)}
                </span>
              </div>
              
              <h3 className="mt-3 text-center text-sm font-medium truncate">
                {level.title}
              </h3>
              
              <div className="mt-2 text-center">
                <span className={getDifficultyClassName(level.status)}>
                  {level.difficulty}
                </span>
              </div>
              
              <div className="mt-2 flex justify-center items-center gap-1">
                <span className="text-xs text-quitalpha">XP {level.xp}</span>
                {level.stars > 0 && (
                  <div className="flex gap-1">
                    {Array(3).fill(0).map((_, i) => (
                      <span
                        key={i}
                        className={i < level.stars ? "w-2 h-2 rounded-full bg-yellow-400" : "w-2 h-2 rounded-full bg-yellow-200"}
                      />
                    ))}
                  </div>
                )}
              </div>
              
              <a
                href="#"
                onClick={() => {
                  if (level.status === "AVAILABLE" || level.status === "IN_PROGRESS") {
                    navigate(`/levels/${level.number}`);
                  } else if (level.status === "LOCKED") {
                    alert('Level ' + level.number + ' is locked. Complete previous levels to unlock.');
                  }
                }}
                className="w-full p-2 transition-colors hover:bg-white/10"
                aria-label={`Level ${level.number}: ${getStatusText(level.status)}`}
              >
                <p className="text-center text-xs text-sub">{level.learningObjective}</p>
              </a>
            </div>
          ))}
        </div>

        {levelMap && (
          <div className="mt-6 p-4 rounded-xl bg-card border-border">
            <h3 className="font-medium mb-3">Progress Summary</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-sub">Overall Level</span>
                <p className="font-medium">{levelMap.overallLevel}</p>
              </div>
              <div>
                <span className="text-sub">Skill Score</span>
                <p className="font-medium">
                  {Math.round(levelMap.overallSkillScore)} / 100
                </p>
              </div>
              <div>
                <span className="text-sub">Assessment</span>
                <p className="font-medium">
                  {levelMap.assessmentCompleted ? "Completed" : "In Progress"}
                </p>
              </div>
              <div>
                <span className="text-sub">Levels</span>
                <p className="font-medium">
                  {levelMap.levels.length} total
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function getDifficultyColor(difficulty) {
  const colors = {
    EASY: "bg-green-100 text-green-800",
    MEDIUM: "bg-yellow-100 text-yellow-800",
    HARD: "bg-red-100 text-red-800"
  };
  return colors[difficulty] || "bg-gray-100 text-gray-800";
}

function getStatusBadgeClass(status) {
  const classes = {
    LOCKED: "bg-gray-200 text-gray-600",
    AVAILABLE: "bg-green-100 text-green-800",
    IN_PROGRESS: "bg-blue-100 text-blue-600",
    COMPLETED: "bg-purple-100 text-purple-800",
    MASTERED: "bg-gold-100 text-gold-800"
  };
  return classes[status] || "bg-gray-200 text-gray-600";
}

function getLevelIndicatorClasses(status) {
  let classes = "w-6 h-6 rounded-full border";
  if (status === "LOCKED") classes += " border-transparent bg-gray-300";
  if (status === "AVAILABLE") classes += " bg-green-400";
  if (status === "IN_PROGRESS") classes += " bg-blue-400";
  if (status === "MASTERED") classes += " bg-gold-500";
  if (status !== "LOCKED") classes += " border";
  return classes + " opacity-" + (status === "LOCKED" ? "50" : "100");
}

function getStatusText(status) {
  const texts = {
    LOCKED: "Locked",
    AVAILABLE: "Available",
    IN_PROGRESS: "In Progress",
    COMPLETED: "Completed",
    MASTERED: "Mastered"
  };
  return texts[status] || status;
}

function getStatusClassName(status) {
  return "text-xs font-medium " + (status === "LOCKED" ? "text-gray-500" : status === "AVAILABLE" ? "text-green-600" : status === "IN_PROGRESS" ? "text-blue-600" : status === "MASTERED" ? "text-gold-600" : "text-green-600") + (status === "LOCKED" ? " opacity-50" : "") + " " + getStatusBadgeClass(status);
}

function getDifficultyClassName(status) {
  return "text-xs font-semibold " + (status === "LOCKED" ? "text-gray-400" : "text-text") + " px-2 py-0.5 rounded bg-white/50 backdrop-blur";
}