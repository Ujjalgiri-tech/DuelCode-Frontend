import { lazy, Suspense, useEffect } from "react";
import { createBrowserRouter, RouterProvider, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAuthModal } from "../context/useAuthModal";
import { AuthModal } from "../components/auth/AuthModal";
import LevelsPage from "../pages/Levels/LevelsPage";
import LevelDetailPage from "../pages/LevelDetail/LevelDetailPage";
import LandingPage from "../pages/Landing/Landing";
import { Loading } from "../components/common/Spinner";

const LevelOnePage = lazy(() => import("../pages/LevelOne/LevelOnePage"));
const ChallengeArenaPage = lazy(() => import("../pages/Challenge/ChallengeArena"));
import OAuthCallbackPage from "../pages/Auth/OAuthCallback";
import EmailOtpLoginPage from "../pages/Auth/EmailOtpLogin";
import OtpVerificationPage from "../pages/Auth/OtpVerification";
import DashboardPage from "../pages/Dashboard/Dashboard";
import MyLearningPage from "../pages/Learning/MyLearning";
import MyProgressPage from "../pages/Progress/MyProgress";
import SkillAnalyticsPage from "../pages/Analytics/SkillAnalytics";
import QuestionsPage from "../pages/Questions/QuestionList";
import QuestionDetailPage from "../pages/Questions/QuestionDetail";
import SolvedPage from "../pages/Solved/Solved";
import SubmissionsPage from "../pages/Submissions/Submissions";
import ProfilePage from "../pages/Profile/Profile";
import LeaderboardPage from "../pages/Leaderboard/Leaderboard";
import ChallengesPage from "../pages/Challenges/Challenges";
import ChallengeRoomPage from "../pages/ChallengeRoom/ChallengeRoom";
import SettingsPage from "../pages/Settings/Settings";
import AdminDashboardPage from "../pages/Admin/AdminDashboard";
import AdminQuestionsPage from "../pages/Admin/AdminQuestions";
import AdminUsersPage from "../pages/Admin/AdminUsers";
import AdminChallengesPage from "../pages/Admin/AdminChallenges";
import AdminAdvertisementPage from "../pages/Admin/AdminAdvertisement";
import AdminRevenuePage from "../pages/Admin/AdminRevenue";
import AdminSettingsPage from "../pages/Admin/AdminSettings";
import { ProtectedRoute } from "../components/layout/ProtectedRoute";
import { AdminLayout } from "../components/admin/AdminLayout";
import Layout from "../components/layout/Layout";

export function AppRoutes() {
  return <RouterProvider router={router} />;
}

/**
 * Root layout INSIDE the router context.
 *
 * AuthModal must live here (not as a sibling of RouterProvider in App.jsx):
 * its forms call useNavigate(), which throws "useNavigate() may be used only
 * in the context of a <Router>" when rendered outside RouterProvider — that
 * crash unmounted the entire app the moment the modal opened.
 */
function RootLayout() {
  return (
    <>
      <Outlet />
      <AuthModal />
    </>
  );
}

function RequireAdmin({ children, activeKey }) {
  const { isAdmin, loading, user } = useAuth();
  const { openLogin } = useAuthModal();
  const needsLogin = !loading && !user;

  useEffect(() => { if (needsLogin) openLogin(); }, [needsLogin, openLogin]);

  if (loading) return null;
  if (!user) return null; // shared auth modal is open; no navigation
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return <AdminLayout activeKey={activeKey}>{children}</AdminLayout>;
}

function ProtectedLayout({ children }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

/**
 * Legacy inbound links to the removed standalone auth pages.
 * They render the current landing page and open the shared modal
 * instead of showing a separate full-page login / register screen.
 * No navigation occurs when opening the modal.
 */
function LegacyAuthRoute({ mode }) {
  const { openLogin, openRegister } = useAuthModal();
  useEffect(() => {
    if (mode === "register") openRegister();
    else openLogin();
  }, [mode, openLogin, openRegister]);
  return <LandingPage />;
}

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: "/", element: <LandingPage /> },
      {
        path: "/level-1",
        element: (
          <Suspense fallback={<Loading message="Loading Level 1..." className="min-h-screen" />}>
            <LevelOnePage />
          </Suspense>
        ),
      },
      {
        path: "/challenge",
        element: (
          <Suspense fallback={<Loading message="Loading Challenge Arena..." className="min-h-screen" />}>
            <ChallengeArenaPage />
          </Suspense>
        ),
      },
      { path: "/login", element: <LegacyAuthRoute mode="login" /> },
      { path: "/register", element: <LegacyAuthRoute mode="register" /> },
      { path: "/auth/callback", element: <OAuthCallbackPage /> },
      { path: "/auth/error", element: <OAuthCallbackPage /> },
      { path: "/auth/otp-login", element: <EmailOtpLoginPage /> },
      { path: "/auth/otp-verify", element: <OtpVerificationPage /> },

      { path: "/dashboard", element: <ProtectedLayout><DashboardPage /></ProtectedLayout> },
      { path: "/learning", element: <ProtectedLayout><MyLearningPage /></ProtectedLayout> },
      { path: "/progress", element: <ProtectedLayout><MyProgressPage /></ProtectedLayout> },
      { path: "/analytics", element: <ProtectedLayout><SkillAnalyticsPage /></ProtectedLayout> },
      { path: "/questions", element: <ProtectedLayout><QuestionsPage /></ProtectedLayout> },
      { path: "/questions/:id", element: <ProtectedLayout><QuestionDetailPage /></ProtectedLayout> },
      { path: "/solved", element: <ProtectedLayout><SolvedPage /></ProtectedLayout> },
      { path: "/submissions", element: <ProtectedLayout><SubmissionsPage /></ProtectedLayout> },
      { path: "/profile", element: <ProtectedLayout><ProfilePage /></ProtectedLayout> },
      { path: "/leaderboard", element: <ProtectedLayout><LeaderboardPage /></ProtectedLayout> },
      { path: "/challenges", element: <ProtectedLayout><ChallengesPage /></ProtectedLayout> },
      { path: "/challenges/:id", element: <ProtectedLayout><ChallengeRoomPage /></ProtectedLayout> },
      { path: "/levels", element: <ProtectedLayout><LevelsPage /></ProtectedLayout> },
      { path: "/levels/:level", element: <ProtectedLayout><LevelDetailPage /></ProtectedLayout> },
      { path: "/settings", element: <ProtectedLayout><SettingsPage /></ProtectedLayout> },

      { path: "/admin", element: <RequireAdmin activeKey="dashboard"><AdminDashboardPage /></RequireAdmin> },
      { path: "/admin/questions", element: <RequireAdmin activeKey="questions"><AdminQuestionsPage /></RequireAdmin> },
      { path: "/admin/advertisement", element: <RequireAdmin activeKey="advertisement"><AdminAdvertisementPage /></RequireAdmin> },
      { path: "/admin/revenue", element: <RequireAdmin activeKey="revenue"><AdminRevenuePage /></RequireAdmin> },
      { path: "/admin/users", element: <RequireAdmin activeKey="users"><AdminUsersPage /></RequireAdmin> },
      { path: "/admin/challenges", element: <RequireAdmin activeKey="challenges"><AdminChallengesPage /></RequireAdmin> },
      { path: "/admin/settings", element: <RequireAdmin activeKey="settings"><AdminSettingsPage /></RequireAdmin> },

      { path: "*", element: <ProtectedLayout><NotFound /></ProtectedLayout> },
    ],
  },
]);

function NotFound() {
  return (
    <div className="p-8 text-center">
      <h1 className="text-2xl font-bold text-text-h mb-2">Page not found</h1>
      <p className="text-sm text-sub mb-4">That page doesn't exist.</p>
      <a href="/dashboard" className="text-accent hover:underline">Back to dashboard</a>
    </div>
  );
}
