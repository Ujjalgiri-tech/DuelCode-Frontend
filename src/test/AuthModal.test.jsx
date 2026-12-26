import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';

const { mockLogin, mockAuthLogin, mockAuthRegister, mockForceChange, mockForgot, mockReset, mockOtpStatus } = vi.hoisted(() => ({
  mockLogin: vi.fn(),
  mockAuthLogin: vi.fn(),
  mockAuthRegister: vi.fn(),
  mockForceChange: vi.fn(),
  mockForgot: vi.fn(),
  mockReset: vi.fn(),
  mockOtpStatus: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ login: mockLogin, user: null }) }));
vi.mock('../services/authService', () => ({
  authService: {
    login: mockAuthLogin,
    register: mockAuthRegister,
    changePasswordOnFirstLogin: mockForceChange,
    forgotPassword: mockForgot,
    resetPassword: mockReset,
    otpDeliveryStatus: mockOtpStatus,
    resendOtp: vi.fn(),
    // mirrors the real helper in authService.js
    isPasswordChangeRequired: (err) =>
      err?.status === 401 && /must change your password/i.test(err?.message || ''),
  },
}));
vi.mock('../services/api', () => ({
  API_BASE: 'http://localhost:8080',
  getRemember: () => true,
  setRemember: vi.fn(),
}));

import { AuthModalProvider } from '../context/AuthModalContext';
import { useAuthModal } from '../context/useAuthModal';
import { AuthModal } from '../components/auth/AuthModal';

function Harness() {
  const { openLogin, openRegister, closeAuthModal, mode } = useAuthModal();
  return (
    <div>
      <button onClick={openLogin}>trigger-login</button>
      <button onClick={openRegister}>trigger-register</button>
      <button onClick={closeAuthModal}>trigger-close</button>
      <span data-testid="mode">{mode}</span>
      <AuthModal />
    </div>
  );
}

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

function renderModal() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthModalProvider>
        <Harness />
      </AuthModalProvider>
      <LocationDisplay />
    </MemoryRouter>
  );
}

async function openLogin(user) { await user.click(screen.getByText('trigger-login')); }
async function openRegister(user) { await user.click(screen.getByText('trigger-register')); }

beforeEach(() => { vi.clearAllMocks(); });

describe('AuthModal', () => {
  it('renders nothing while closed', () => {
    renderModal();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the Login view inside the same page', async () => {
    const user = userEvent.setup();
    renderModal();
    await openLogin(user);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
    expect(screen.getByText('Sign in to continue your coding journey.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Forgot password' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create an account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close dialog' })).toBeInTheDocument();
    expect(screen.getByText("Don't have an account?")).toBeInTheDocument();
  });

  it('opens the Register view', async () => {
    const user = userEvent.setup();
    renderModal();
    await openRegister(user);
    expect(screen.getByRole('heading', { name: 'Create Your Account' })).toBeInTheDocument();
    expect(screen.getByText('Join DuelCode and improve your programming skills.')).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByText('Already have an account?')).toBeInTheDocument();
  });

  it('switches Login <-> Register without closing', async () => {
    const user = userEvent.setup();
    renderModal();
    await openLogin(user);
    await user.click(screen.getByRole('button', { name: 'Create an account' }));
    expect(screen.getByRole('heading', { name: 'Create Your Account' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Welcome Back' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('opens the dedicated Forgot Password modal and returns to Login', async () => {
    const user = userEvent.setup();
    renderModal();
    await openLogin(user);
    await user.click(screen.getByRole('button', { name: 'Forgot password' }));
    expect(screen.getByRole('heading', { name: 'Forgot Your Password?' })).toBeInTheDocument();
    expect(screen.getByText('Enter your registered email address to receive a password reset code.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send Reset Code' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Reset code')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to Login' }));
    expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
  });

  it('Forgot Password sends through the real API, then opens a separate Reset Password modal', async () => {
    const user = userEvent.setup();
    mockForgot.mockResolvedValueOnce({
      requestId: 'req-1', status: 'SENT',
      message: 'Your verification code was sent. Check your inbox and spam folder.',
      retryAfterSeconds: 60, expiresInSeconds: 300,
    });
    mockReset.mockResolvedValueOnce(null);
    renderModal();
    await openLogin(user);
    await user.click(screen.getByRole('button', { name: 'Forgot password' }));
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.click(screen.getByRole('button', { name: 'Send Reset Code' }));
    await waitFor(() => expect(mockForgot).toHaveBeenCalledWith({ email: 'jane@example.com' }));
    expect(screen.getByRole('heading', { name: 'Forgot Your Password?' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Reset code')).not.toBeInTheDocument();
    expect((await screen.findByRole('status')).textContent).toMatch(/sent/i);

    await user.click(screen.getByRole('button', { name: /Enter Reset Code/i }));
    expect(screen.getByRole('heading', { name: 'Verify OTP & Set New Password' })).toBeInTheDocument();
    expect(screen.getByText(/jane@example\.com/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Reset code'), '123456');
    await user.type(screen.getByLabelText('New password'), 'NewPass@123');
    await user.type(screen.getByLabelText('Confirm new password'), 'NewPass@123');
    await user.click(screen.getByRole('button', { name: 'Reset Password' }));
    await waitFor(() => expect(mockReset).toHaveBeenCalledWith({
      email: 'jane@example.com', otp: '123456', newPassword: 'NewPass@123', confirmNewPassword: 'NewPass@123',
    }));
    expect((await screen.findByRole('status')).textContent).toMatch(/password was reset/i);
    await user.click(screen.getByRole('button', { name: 'Back to Login' }));
    expect(screen.getByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
  });

  it('tracks async OTP delivery: accepted state, polling, then SENT before reset', async () => {
    const user = userEvent.setup();
    mockForgot.mockResolvedValueOnce({
      requestId: 'req-poll', status: 'ACCEPTED',
      message: 'Your request was accepted. Email delivery is starting.',
      retryAfterSeconds: 60, expiresInSeconds: 300,
    });
    mockOtpStatus.mockResolvedValueOnce({
      requestId: 'req-poll', status: 'SENT',
      message: 'Your verification code was sent successfully.',
      retryAfterSeconds: 59, expiresInSeconds: 299,
    });
    renderModal();
    await openLogin(user);
    await user.click(screen.getByRole('button', { name: 'Forgot password' }));
    await user.type(screen.getByLabelText('Email address'), 'poll@example.com');
    await user.click(screen.getByRole('button', { name: 'Send Reset Code' }));
    expect(await screen.findByText(/Request accepted\. Sending your reset code/i)).toBeInTheDocument();
    await waitFor(() => expect(mockOtpStatus).toHaveBeenCalledWith('req-poll'), { timeout: 3000 });
    expect(await screen.findByText(/sent successfully/i, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Enter Reset Code/i }, {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it('shows a clear error when OTP delivery fails and does not continue', async () => {
    const user = userEvent.setup();
    mockForgot.mockResolvedValueOnce({
      requestId: null, status: 'FAILED',
      message: "We couldn't send your email right now. Please try again later.",
      errorCode: 'SMTP_NOT_CONFIGURED', retryAfterSeconds: 60,
    });
    renderModal();
    await openLogin(user);
    await user.click(screen.getByRole('button', { name: 'Forgot password' }));
    await user.type(screen.getByLabelText('Email address'), 'fail@example.com');
    await user.click(screen.getByRole('button', { name: 'Send Reset Code' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't send your email/i);
    expect(screen.queryByRole('button', { name: /Enter Reset Code/i })).not.toBeInTheDocument();
  });

  it('does not close the Reset Password modal while a request is processing', async () => {
    const user = userEvent.setup();
    mockForgot.mockResolvedValueOnce({ requestId: 'req-2', status: 'SENT', message: 'Code sent.', retryAfterSeconds: 60, expiresInSeconds: 300 });
    let resolveReset;
    mockReset.mockImplementationOnce(() => new Promise((resolve) => { resolveReset = resolve; }));
    renderModal();
    await openLogin(user);
    await user.click(screen.getByRole('button', { name: 'Forgot password' }));
    await user.type(screen.getByLabelText('Email address'), 'busy@example.com');
    await user.click(screen.getByRole('button', { name: 'Send Reset Code' }));
    await user.click(await screen.findByRole('button', { name: /Enter Reset Code/i }));
    await user.type(screen.getByLabelText('Reset code'), '123456');
    await user.type(screen.getByLabelText('New password'), 'NewPass@123');
    await user.type(screen.getByLabelText('Confirm new password'), 'NewPass@123');
    await user.click(screen.getByRole('button', { name: 'Reset Password' }));
    await waitFor(() => expect(mockReset).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: 'Close dialog' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    resolveReset(null);
    expect(await screen.findByText(/password was reset/i)).toBeInTheDocument();
  });

  it('closes with the X button', async () => {
    const user = userEvent.setup();
    renderModal();
    await openLogin(user);
    await user.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes with Escape', async () => {
    const user = userEvent.setup();
    renderModal();
    await openLogin(user);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes when clicking outside, not when clicking inside', async () => {
    const user = userEvent.setup();
    renderModal();
    await openLogin(user);
    const dialog = screen.getByRole('dialog');
    await user.click(dialog); // inside clicks don't close
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Email address'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    // click the backdrop
    const overlay = dialog.parentElement;
    await user.click(overlay);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('show/hide password toggle works', async () => {
    const user = userEvent.setup();
    renderModal();
    await openLogin(user);
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('locks background scrolling while open and restores on close', async () => {
    const user = userEvent.setup();
    renderModal();
    await openLogin(user);
    expect(document.body.style.overflow).toBe('hidden');
    await user.keyboard('{Escape}');
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  it('shows a clear in-modal error for failed login', async () => {
    const user = userEvent.setup();
    mockAuthLogin.mockRejectedValueOnce(new Error('Invalid credentials'));
    renderModal();
    await openLogin(user);
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Invalid credentials');
    expect(screen.getByRole('dialog')).toBeInTheDocument(); // stays open
  });

  it('shows field validation errors for empty login', async () => {
    const user = userEvent.setup();
    renderModal();
    await openLogin(user);
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(await screen.findByText('Email address is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(mockAuthLogin).not.toHaveBeenCalled();
  });

  it('successful login stores auth + closes', async () => {
    const user = userEvent.setup();
    const authResponse = { token: 'jwt', user: { id: 1, email: 'jane@example.com' } };
    mockAuthLogin.mockResolvedValueOnce(authResponse);
    renderModal();
    await openLogin(user);
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass@1');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    await waitFor(() => expect(mockAuthLogin).toHaveBeenCalledWith({ identifier: 'jane@example.com', password: 'StrongPass@1' }));
    await waitFor(() => expect(mockLogin).toHaveBeenCalledWith(authResponse));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // Successful login must land the user on their dashboard.
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/dashboard'));
  });

  it('failed registration displays a clear error inside the modal', async () => {
    const user = userEvent.setup();
    mockAuthRegister.mockRejectedValueOnce(new Error('Email is already in use'));
    renderModal();
    await openRegister(user);
    await user.type(screen.getByLabelText('Full name'), 'Jane Doe');
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass@1');
    await user.type(screen.getByLabelText('Confirm password'), 'StrongPass@1');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Email is already in use');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('location').textContent).toBe('/'); // did not navigate
  });

  it('registration rejects mismatched passwords before calling backend', async () => {
    const user = userEvent.setup();
    renderModal();
    await openRegister(user);
    await user.type(screen.getByLabelText('Full name'), 'Jane Doe');
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass@1');
    await user.type(screen.getByLabelText('Confirm password'), 'Different@1');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(mockAuthRegister).not.toHaveBeenCalled();
  });

  it('successful registration sends OTP and navigates to the OTP verify page', async () => {
    const user = userEvent.setup();
    mockAuthRegister.mockResolvedValueOnce({ message: 'OTP sent' });
    renderModal();
    await openRegister(user);
    await user.type(screen.getByLabelText('Full name'), 'Jane Doe');
    await user.type(screen.getByLabelText('Email address'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass@1');
    await user.type(screen.getByLabelText('Confirm password'), 'StrongPass@1');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));
    await waitFor(() => expect(mockAuthRegister).toHaveBeenCalledWith({
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      password: 'StrongPass@1',
      confirmPassword: 'StrongPass@1',
    }));
    // No JWT yet: registration must NOT log the user in, it must route to OTP entry.
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(
        '/auth/otp-verify?mode=registration&email=jane%40example.com'
      )
    );
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('must-change-password login forces password rotation before signing in', async () => {
    const user = userEvent.setup();
    mockAuthLogin.mockRejectedValueOnce(
      Object.assign(new Error('Unauthorized: You must change your password before continuing.'), {
        status: 401,
      })
    );
    mockForceChange.mockResolvedValueOnce({
      token: 'fresh-jwt',
      user: { id: 1, email: 'admin@gmail.com', roles: ['ROLE_ADMIN'] },
    });
    renderModal();
    await openLogin(user);
    await user.type(screen.getByLabelText('Email address'), 'admin@gmail.com');
    await user.type(screen.getByLabelText('Password'), 'admin@123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    // The login attempt must NOT sign anyone in; the forced view opens instead.
    expect(await screen.findByRole('heading', { name: 'Set a New Password' })).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Current password'), 'admin@123');
    await user.type(screen.getByLabelText('New password'), 'BrandNew@1');
    await user.type(screen.getByLabelText('Confirm new password'), 'BrandNew@1');
    await user.click(screen.getByRole('button', { name: 'Set New Password' }));

    await waitFor(() =>
      expect(mockForceChange).toHaveBeenCalledWith({
        identifier: 'admin@gmail.com',
        currentPassword: 'admin@123',
        newPassword: 'BrandNew@1',
        confirmNewPassword: 'BrandNew@1',
      })
    );
    await waitFor(() =>
      expect(mockLogin).toHaveBeenCalledWith({
        token: 'fresh-jwt',
        user: { id: 1, email: 'admin@gmail.com', roles: ['ROLE_ADMIN'] },
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // Forced rotation done → the admin lands on the admin panel.
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/admin'));
  });
});
