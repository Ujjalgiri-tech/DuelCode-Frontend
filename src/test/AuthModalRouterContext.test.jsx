import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Environment mocks shared with smoke.test.jsx — these are not under test.
vi.mock('@monaco-editor/react', () => ({ default: () => <div data-testid="editor" />, loader: { config: () => {} } }));
vi.mock('../context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'dark', toggleTheme: () => {}, setTheme: () => {} }),
}));

import { AuthProvider } from '../context/AuthContext';
import { AuthModalProvider } from '../context/AuthModalContext';
import { AppRoutes } from '../routes/AppRoutes';

/**
 * Regression test for the "login/register popup never shows" bug.
 *
 * In the real app AuthModal renders INSIDE RouterProvider (RootLayout), but
 * LoginForm/RegisterForm call useNavigate(). Rendering AuthModal OUTSIDE any
 * router (the structure App.jsx used to have) threw
 *   "useNavigate() may be used only in the context of a <Router>"
 * the moment the modal opened, and React unmounted the entire app —
 * so the popup never appeared.
 *
 * This test deliberately provides NO MemoryRouter around AppRoutes: if the
 * modal is ever moved back outside the router context, these tests fail.
 */
function renderRealApp() {
  return render(
    <AuthProvider>
      <AuthModalProvider>
        <AppRoutes />
      </AuthModalProvider>
    </AuthProvider>
  );
}

describe('AuthModal in the real app structure (no outer router)', () => {
  it('opens the Login modal without crashing on useNavigate', async () => {
    const user = userEvent.setup();
    renderRealApp();

    const loginButtons = await screen.findAllByRole('button', { name: 'Login' });
    await user.click(loginButtons[0]);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Welcome Back')).toBeInTheDocument();
    // LoginForm rendered — it calls useNavigate() and useAuth()
    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument();
  });

  it('opens the Register modal without crashing on useNavigate', async () => {
    const user = userEvent.setup();
    renderRealApp();

    const registerButtons = await screen.findAllByRole('button', { name: 'Register' });
    await user.click(registerButtons[0]);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Create Your Account')).toBeInTheDocument();
    // RegisterForm rendered — it also calls useNavigate()
    expect(screen.getByPlaceholderText('Jane Doe')).toBeInTheDocument();
  });
});
