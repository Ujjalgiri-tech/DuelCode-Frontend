import { lazy, Suspense, useEffect } from "react";
import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";
import { useAuthModal } from "../context/useAuthModal";
import { AuthModal } from "../components/auth/AuthModal";
import LevelsPage from "../pages/Levels/LevelsPage";
import ModuleDetailPage from "../pages/Levels/ModuleDetailPage";
import LevelDetailPage from "../pages/LevelDetail/LevelDetailPage";
import LandingPage from "../pages/Landing/Landing";
import { Loading } from "../components/common/Spinner";
import { BrandLink } from "../components/common/BrandLink";
import { ThemeToggle } from "../components/common/ThemeToggle";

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
import {
  ProtectedRoute,
  AdminRoute,
  GuestRoute,
  UserHomeGuard,
} from "../components/layout/ProtectedRoute";
import Layout from "../components/layout/Layout";

export function AppRoutes() {
  return <RouterProvider router={router} />;
}

/**
 * Root layout INSIDE the router context.
 * AuthModal lives here because its forms call useNavigate().
 */
function RootLayout() {
  return (
    <>
      <Outlet />
      <AuthModal />
    </>
  );
}

function ProtectedLayout({ children }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

function HomeProtectedLayout({ children }) {
  return (
    <ProtectedRoute>
      <Layout>
        <UserHomeGuard>{children}</UserHomeGuard>
      </Layout>
    </ProtectedRoute>
  );
}

/**
 * Legacy inbound links to standalone auth pages.
 * They render the landing page and open the shared modal instead.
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
      { path: "/login", element: <GuestRoute><LegacyAuthRoute mode="login" /></GuestRoute> },
      { path: "/register", element: <GuestRoute><LegacyAuthRoute mode="register" /></GuestRoute> },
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
      { path: "/levels/module/:moduleId", element: <ProtectedLayout><ModuleDetailPage /></ProtectedLayout> },
      { path: "/levels/:level", element: <ProtectedLayout><LevelDetailPage /></ProtectedLayout> },
      { path: "/settings", element: <ProtectedLayout><SettingsPage /></ProtectedLayout> },

      // Canonical username-scoped user routes. The guard verifies the URL
      // username against the authenticated account and routes inside still
      // use the existing canonical paths for links and API calls.
      { path: "/home/:username/dashboard", element: <HomeProtectedLayout><DashboardPage /></HomeProtectedLayout> },
      { path: "/home/:username/learning", element: <HomeProtectedLayout><MyLearningPage /></HomeProtectedLayout> },
      { path: "/home/:username/progress", element: <HomeProtectedLayout><MyProgressPage /></HomeProtectedLayout> },
      { path: "/home/:username/analytics", element: <HomeProtectedLayout><SkillAnalyticsPage /></HomeProtectedLayout> },
      { path: "/home/:username/questions", element: <HomeProtectedLayout><QuestionsPage /></HomeProtectedLayout> },
      { path: "/home/:username/questions/:id", element: <HomeProtectedLayout><QuestionDetailPage /></HomeProtectedLayout> },
      { path: "/home/:username/solved", element: <HomeProtectedLayout><SolvedPage /></HomeProtectedLayout> },
      { path: "/home/:username/submissions", element: <HomeProtectedLayout><SubmissionsPage /></HomeProtectedLayout> },
      { path: "/home/:username/profile", element: <HomeProtectedLayout><ProfilePage /></HomeProtectedLayout> },
      { path: "/home/:username/leaderboard", element: <HomeProtectedLayout><LeaderboardPage /></HomeProtectedLayout> },
      { path: "/home/:username/challenges", element: <HomeProtectedLayout><ChallengesPage /></HomeProtectedLayout> },
      { path: "/home/:username/challenges/:id", element: <HomeProtectedLayout><ChallengeRoomPage /></HomeProtectedLayout> },
      { path: "/home/:username/levels", element: <HomeProtectedLayout><LevelsPage /></HomeProtectedLayout> },
      { path: "/home/:username/levels/module/:moduleId", element: <HomeProtectedLayout><ModuleDetailPage /></HomeProtectedLayout> },
      { path: "/home/:username/levels/:level", element: <HomeProtectedLayout><LevelDetailPage /></HomeProtectedLayout> },
      { path: "/home/:username/settings", element: <HomeProtectedLayout><SettingsPage /></HomeProtectedLayout> },

      { path: "/admin", element: <AdminRoute activeKey="dashboard"><AdminDashboardPage /></AdminRoute> },
      { path: "/admin/questions", element: <AdminRoute activeKey="questions"><AdminQuestionsPage /></AdminRoute> },
      { path: "/admin/advertisement", element: <AdminRoute activeKey="advertisement"><AdminAdvertisementPage /></AdminRoute> },
      { path: "/admin/revenue", element: <AdminRoute activeKey="revenue"><AdminRevenuePage /></AdminRoute> },
      { path: "/admin/users", element: <AdminRoute activeKey="users"><AdminUsersPage /></AdminRoute> },
      { path: "/admin/challenges", element: <AdminRoute activeKey="challenges"><AdminChallengesPage /></AdminRoute> },
      { path: "/admin/settings", element: <AdminRoute activeKey="settings"><AdminSettingsPage /></AdminRoute> },

      { path: "*", element: <NotFound /> },
    ],
  },
]);

function NotFound() {
  return (
    <div className="dc-not-found">
      <div className="dc-access-denied__top">
        <BrandLink />
        <ThemeToggle />
      </div>
      <div className="dc-access-denied__card">
        <span className="dc-not-found__code" aria-hidden="true">404</span>
        <h1>Page not found</h1>
        <p>We couldn't find what you're looking for. That page doesn't exist.</p>
        <a href="/" className="btn primary">Back to home</a>
      </div>
    </div>
  );
}
