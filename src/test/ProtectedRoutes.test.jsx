import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";

const { mockUseAuth, mockLogin, mockAuthLogin } = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
  mockLogin: vi.fn(),
  mockAuthLogin: vi.fn(),
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));
vi.mock("../services/authService", () => ({
  authService: {
    login: mockAuthLogin,
    isPasswordChangeRequired: () => false,
  },
}));
vi.mock("../services/api", () => ({
  API_BASE: "http://localhost:8080",
  getRemember: () => true,
  setRemember: vi.fn(),
}));
vi.mock("../context/ThemeContext", () => ({
  useTheme: () => ({ theme: "dark", toggleTheme: () => {}, setTheme: () => {} }),
}));
vi.mock("../components/admin/AdminLayout", () => ({
  AdminLayout: ({ children }) => <div data-testid="admin-layout">{children}</div>,
}));

import { AuthModalProvider } from "../context/AuthModalContext";
import { useAuthModal } from "../context/useAuthModal";
import { AuthModal } from "../components/auth/AuthModal";
import { ProtectedRoute, AdminRoute } from "../components/layout/ProtectedRoute";
import { RETURN_ROUTE_KEY } from "../services/returnRoute";

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
});

function OpenLoginButton() {
  const { openLogin } = useAuthModal();
  return <button type="button" onClick={() => openLogin()}>Open login</button>;
}

function renderGuarded(path, element) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthModalProvider>
        <Routes>
          <Route path={path} element={element} />
          <Route path="/dashboard" element={<div>Dashboard page</div>} />
        </Routes>
        <AuthModal />
      </AuthModalProvider>
    </MemoryRouter>
  );
}

describe("protected routes", () => {
  it("does not render dashboard for logged-out visitors, preserves the destination and opens login with notice", async () => {
    mockUseAuth.mockReturnValue({ loading: false, isAuthenticated: false, user: null, isAdmin: false, login: mockLogin });
    renderGuarded("/dashboard", <ProtectedRoute><div>Secret dashboard</div></ProtectedRoute>);
    expect(screen.queryByText("Secret dashboard")).not.toBeInTheDocument();
    expect(await screen.findByText("Please log in to access your dashboard.")).toBeInTheDocument();
    expect(sessionStorage.getItem(RETURN_ROUTE_KEY)).toBe("/dashboard");
  });

  it("restores the originally requested page after login", async () => {
    mockUseAuth.mockReturnValue({ loading: false, isAuthenticated: false, user: null, isAdmin: false, login: mockLogin });
    mockAuthLogin.mockResolvedValueOnce({
      token: "jwt",
      user: { id: 4, username: "bipin", roles: ["ROLE_USER"] },
    });
    sessionStorage.setItem(RETURN_ROUTE_KEY, "/home/bipin/profile");
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <AuthModalProvider>
          <Routes>
            <Route path="/dashboard" element={<div>Dashboard page</div>} />
            <Route path="/home/:username/profile" element={<div>Original profile page</div>} />
          </Routes>
          <OpenLoginButton />
          <AuthModal />
        </AuthModalProvider>
      </MemoryRouter>
    );
    await user.click(screen.getByRole("button", { name: "Open login" }));
    await user.type(screen.getByPlaceholderText("you@example.com"), "bipin@gmail.com");
    await user.type(screen.getByLabelText("Password"), "StrongPass@1");
    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("Original profile page")).toBeInTheDocument();
  });

  it("ignores a return route that belongs to a different username", async () => {
    mockUseAuth.mockReturnValue({ loading: false, isAuthenticated: false, user: null, isAdmin: false, login: mockLogin });
    mockAuthLogin.mockResolvedValueOnce({
      token: "jwt",
      user: { id: 4, username: "bipin", roles: ["ROLE_USER"] },
    });
    sessionStorage.setItem(RETURN_ROUTE_KEY, "/home/someoneelse/dashboard");
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <AuthModalProvider>
          <Routes>
            <Route path="/dashboard" element={<div>Dashboard page</div>} />
            <Route path="/home/:username/dashboard" element={<div>Other user's dashboard</div>} />
          </Routes>
          <OpenLoginButton />
          <AuthModal />
        </AuthModalProvider>
      </MemoryRouter>
    );
    await user.click(screen.getByRole("button", { name: "Open login" }));
    await user.type(screen.getByPlaceholderText("you@example.com"), "bipin@gmail.com");
    await user.type(screen.getByLabelText("Password"), "StrongPass@1");
    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("Dashboard page")).toBeInTheDocument();
    expect(screen.queryByText("Other user's dashboard")).not.toBeInTheDocument();
  });

  it("shows access denied for a normal user opening an admin route", () => {
    mockUseAuth.mockReturnValue({
      loading: false, isAuthenticated: true, user: { id: 4, username: "bipin", roles: ["ROLE_USER"] }, isAdmin: false,
    });
    renderGuarded("/admin", <AdminRoute activeKey="dashboard"><div>Admin secret data</div></AdminRoute>);
    expect(screen.queryByText("Admin secret data")).not.toBeInTheDocument();
    expect(screen.getByText("Admin access only")).toBeInTheDocument();
    expect(screen.getByText("You don't have permission to access this page.")).toBeInTheDocument();
  });

  it("asks unauthenticated visitors to log in before opening an admin route", async () => {
    mockUseAuth.mockReturnValue({ loading: false, isAuthenticated: false, user: null, isAdmin: false });
    renderGuarded("/admin", <AdminRoute activeKey="dashboard"><div>Admin secret data</div></AdminRoute>);
    expect(screen.queryByText("Admin secret data")).not.toBeInTheDocument();
    expect(await screen.findByText("Please log in to access the admin panel.")).toBeInTheDocument();
    expect(sessionStorage.getItem(RETURN_ROUTE_KEY)).toBe("/admin");
  });

  it("renders admin pages only for ADMIN accounts", () => {
    mockUseAuth.mockReturnValue({
      loading: false, isAuthenticated: true, user: { id: 1, username: "admin", roles: ["ROLE_ADMIN"] }, isAdmin: true,
    });
    renderGuarded("/admin", <AdminRoute activeKey="dashboard"><div>Admin data</div></AdminRoute>);
    expect(screen.getByTestId("admin-layout")).toBeInTheDocument();
    expect(screen.getByText("Admin data")).toBeInTheDocument();
  });
});
