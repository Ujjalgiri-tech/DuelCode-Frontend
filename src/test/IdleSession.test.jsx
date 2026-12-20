import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';

const { mockMe, mockClearAuth, mockLogout } = vi.hoisted(() => ({
  mockMe: vi.fn(),
  mockClearAuth: vi.fn(),
  mockLogout: vi.fn(async () => {}),
}));

vi.mock('../services/authService', () => ({
  authService: { me: mockMe, logout: mockLogout },
}));
vi.mock('../services/api', () => ({
  getToken: () => 'jwt-token',
  clearAuth: mockClearAuth,
}));

import { AuthProvider, useAuth } from '../context/AuthContext';
import { startIdleSession, stopIdleSession, IDLE_MINUTES } from '../services/sessionTimer';

const IDLE_MS = IDLE_MINUTES * 60 * 1000;

function Probe() {
  const { user, authError } = useAuth();
  return (
    <div data-testid="state">
      {user ? `in:${user.email}` : 'out'}|{authError || '-'}
    </div>
  );
}

describe('sessionTimer (sliding idle expiry)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    stopIdleSession();
    vi.useRealTimers();
  });

  it(`expires ${IDLE_MINUTES} minutes after the last activity`, () => {
    const onExpire = vi.fn();
    startIdleSession(onExpire);
    act(() => vi.advanceTimersByTime(IDLE_MS - 1));
    expect(onExpire).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('any activity slides the expiry forward (never expires an active user)', () => {
    const onExpire = vi.fn();
    startIdleSession(onExpire);
    // Keep interacting every 10 minutes for 45 minutes total.
    for (let i = 0; i < 4; i++) {
      act(() => vi.advanceTimersByTime(10 * 60 * 1000));
      act(() => window.dispatchEvent(new Event('pointerdown')));
    }
    expect(onExpire).not.toHaveBeenCalled();
    // Now go silent for the full idle window → it expires.
    act(() => vi.advanceTimersByTime(IDLE_MS));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('stopIdleSession cancels the pending expiry', () => {
    const onExpire = vi.fn();
    startIdleSession(onExpire);
    stopIdleSession();
    act(() => vi.advanceTimersByTime(IDLE_MS * 2));
    expect(onExpire).not.toHaveBeenCalled();
  });
});

describe('AuthContext idle-session wiring', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockClearAuth.mockClear();
    mockLogout.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  async function renderSignedIn() {
    mockMe.mockResolvedValue({ id: 1, email: 'jane@example.com', roles: ['ROLE_USER'] });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );
    await act(async () => {}); // flush bootstrap (/me)
    expect(screen.getByTestId('state')).toHaveTextContent('in:jane@example.com');
  }

  it('signs the user out after 15 idle minutes (clears stored auth)', async () => {
    await renderSignedIn();

    await act(async () => vi.advanceTimersByTime(IDLE_MS));

    const state = screen.getByTestId('state');
    expect(state).toHaveTextContent('out');
    expect(state).toHaveTextContent(/Session expired after 15 minutes of inactivity/);
    expect(mockClearAuth).toHaveBeenCalled();
    // token revoked server-side too (best effort)
    expect(mockLogout).toHaveBeenCalled();
  });

  it('keeps the session alive while the user keeps interacting', async () => {
    await renderSignedIn();

    // Interact every 10 minutes for 40 minutes — longer than the idle window.
    for (let i = 0; i < 4; i++) {
      await act(async () => {
        vi.advanceTimersByTime(10 * 60 * 1000);
        window.dispatchEvent(new Event('pointerdown'));
      });
    }
    expect(screen.getByTestId('state')).toHaveTextContent('in:jane@example.com');
    expect(mockClearAuth).not.toHaveBeenCalled();

    // Stop touching anything for the full window → session drops.
    await act(async () => vi.advanceTimersByTime(IDLE_MS));
    expect(screen.getByTestId('state')).toHaveTextContent('out');
    expect(mockClearAuth).toHaveBeenCalled();
  });

  it('does not run an idle timer for signed-out visitors', async () => {
    mockMe.mockRejectedValue(new Error('no session'));
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );
    await act(async () => {});

    await act(async () => vi.advanceTimersByTime(IDLE_MS * 2));
    expect(screen.getByTestId('state')).toHaveTextContent('out');
    // No spurious "session expired" error for someone who was never signed in.
    expect(screen.getByTestId('state')).not.toHaveTextContent(/Session expired/);
    expect(mockClearAuth).not.toHaveBeenCalled();
  });
});
