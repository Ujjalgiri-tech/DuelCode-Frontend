import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LandingPage from "../pages/Landing/Landing";
import LoginPage from "../pages/Auth/Login";
import RegisterPage from "../pages/Auth/Register";
import OAuthCallbackPage from "../pages/Auth/OAuthCallback";
import DashboardPage from "../pages/Dashboard/Dashboard";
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

function RequireAdmin({ children, activeKey }) {
  const { isAdmin, loading, user } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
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

const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "/auth/callback", element: <OAuthCallbackPage /> },
  { path: "/auth/error", element: <OAuthCallbackPage /> },

  { path: "/dashboard", element: <ProtectedLayout><DashboardPage /></ProtectedLayout> },
  { path: "/questions", element: <ProtectedLayout><QuestionsPage /></ProtectedLayout> },
  { path: "/questions/:id", element: <ProtectedLayout><QuestionDetailPage /></ProtectedLayout> },
  { path: "/solved", element: <ProtectedLayout><SolvedPage /></ProtectedLayout> },
  { path: "/submissions", element: <ProtectedLayout><SubmissionsPage /></ProtectedLayout> },
  { path: "/profile", element: <ProtectedLayout><ProfilePage /></ProtectedLayout> },
  { path: "/leaderboard", element: <ProtectedLayout><LeaderboardPage /></ProtectedLayout> },
  { path: "/challenges", element: <ProtectedLayout><ChallengesPage /></ProtectedLayout> },
  { path: "/challenges/:id", element: <ProtectedLayout><ChallengeRoomPage /></ProtectedLayout> },
  { path: "/settings", element: <ProtectedLayout><SettingsPage /></ProtectedLayout> },

  { path: "/admin", element: <RequireAdmin activeKey="dashboard"><AdminDashboardPage /></RequireAdmin> },
  { path: "/admin/questions", element: <RequireAdmin activeKey="questions"><AdminQuestionsPage /></RequireAdmin> },
  { path: "/admin/advertisement", element: <RequireAdmin activeKey="advertisement"><AdminAdvertisementPage /></RequireAdmin> },
  { path: "/admin/revenue", element: <RequireAdmin activeKey="revenue"><AdminRevenuePage /></RequireAdmin> },
  { path: "/admin/users", element: <RequireAdmin activeKey="users"><AdminUsersPage /></RequireAdmin> },
  { path: "/admin/challenges", element: <RequireAdmin activeKey="challenges"><AdminChallengesPage /></RequireAdmin> },
  { path: "/admin/settings", element: <RequireAdmin activeKey="settings"><AdminSettingsPage /></RequireAdmin> },

  { path: "*", element: <ProtectedLayout><NotFound /></ProtectedLayout> },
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
