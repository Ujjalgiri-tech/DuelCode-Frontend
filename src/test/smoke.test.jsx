import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mockUser = { id: 1, username: 'dev', fullName: 'Dev User', email: 'd@x.com', roles: ['ROLE_USER'], profilePicture: '' };
vi.mock('@monaco-editor/react', () => ({ default: () => <div data-testid="editor" />, loader: { config: () => {} } }));
vi.mock('../context/ThemeContext', () => ({ useTheme: () => ({ theme: 'dark', toggleTheme: () => {}, setTheme: () => {} }) }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: mockUser, isAdmin: false, logout: () => {}, refreshUser: async () => {}, login: () => {} }) }));

const emptyPage = { data: { content: [], totalElements: 0, totalPages: 0 } };

vi.mock('../services/submissionService', () => ({ submissionService: { history: async () => emptyPage, solved: async () => ({ data: [] }), poll: async () => ({}) } }));
vi.mock('../services/questionService', () => ({ questionService: { list: async () => emptyPage, get: async () => ({ data: { id: 1, title: 'P', supportedLanguages: [], starterCode: {}, exampleList: [] } }), sampleTestCases: async () => ({ data: [] }) } }));
vi.mock('../services/recommendationService', () => ({ recommendationService: { next: async () => ({ data: null }) } }));
vi.mock('../services/moduleService', () => ({ moduleService: { list: async () => ({ data: [] }) } }));
vi.mock('../services/challengeService', () => ({ challengeService: { list: async () => emptyPage, listInvitations: async () => emptyPage, listSentInvitations: async () => emptyPage, listDevelopers: async () => emptyPage, get: async () => ({ data: null }) } }));
vi.mock('../services/leaderboardService', () => ({ leaderboardService: { overall: async () => ({ data: [] }), contest: async () => ({ data: [] }) } }));
vi.mock('../services/userService', () => ({ userService: { preferences: async () => ({}), updatePreferences: async () => ({}), updateProfile: async () => ({}) } }));
vi.mock('../services/authService', () => ({ authService: { updateProfile: async () => ({}) } }));
vi.mock('../services/codeService', () => ({ codeService: { languages: async () => ({ data: [] }), run: async () => ({ data: {} }), submit: async () => ({ data: {} }) } }));

import Dashboard from '../pages/Dashboard/Dashboard';
import QuestionList from '../pages/Questions/QuestionList';
import QuestionDetail from '../pages/Questions/QuestionDetail';
import Solved from '../pages/Solved/Solved';
import Submissions from '../pages/Submissions/Submissions';
import Profile from '../pages/Profile/Profile';
import Leaderboard from '../pages/Leaderboard/Leaderboard';
import Challenges from '../pages/Challenges/Challenges';
import ChallengeRoom from '../pages/ChallengeRoom/ChallengeRoom';
import Settings from '../pages/Settings/Settings';
import Landing from '../pages/Landing/Landing';
import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';
import Sidebar from '../components/layout/Sidebar';

function renderAt(el, path = '/') {
  return render(<MemoryRouter initialEntries={[path]}>{el}</MemoryRouter>);
}

beforeEach(() => vi.clearAllMocks());

describe('render smoke tests', () => {
  it('Landing renders', () => { renderAt(<Landing />); expect(screen.getAllByText(/DuelCode|Master your code/i).length).toBeGreaterThan(0); });
  it('Login renders', () => { renderAt(<Login />, '/login'); expect(screen.getByRole('button', { name: /Sign in/i })).toBeInTheDocument(); });
  it('Register renders', () => { renderAt(<Register />, '/register'); expect(screen.getByRole('button', { name: /Create account/i })).toBeInTheDocument(); });
  it('Sidebar renders (Avatar/cn)', () => { renderAt(<Sidebar />); expect(screen.getByText('Dashboard')).toBeInTheDocument(); });
  it('Dashboard renders empty state', async () => { renderAt(<Dashboard />, '/dashboard'); expect(await screen.findByText('Problems solved')).toBeInTheDocument(); });
  it('QuestionList renders empty', async () => { renderAt(<QuestionList />, '/questions'); expect(await screen.findByText(/No problems match/i)).toBeInTheDocument(); });
  it('QuestionDetail renders', async () => { renderAt(<QuestionDetail />, '/questions/1'); expect(await screen.findByText('P')).toBeInTheDocument(); });
  it('Solved renders', async () => { renderAt(<Solved />, '/solved'); expect(await screen.findByText(/No accepted submissions yet/i)).toBeInTheDocument(); });
  it('Submissions renders', async () => { renderAt(<Submissions />, '/submissions'); expect(await screen.findByText(/No submissions yet/i)).toBeInTheDocument(); });
  it('Profile renders', async () => { renderAt(<Profile />, '/profile'); expect(await screen.findByText(/Your profile/i)).toBeInTheDocument(); });
  it('Leaderboard renders', async () => { renderAt(<Leaderboard />, '/leaderboard'); expect(await screen.findByText(/No rankings yet/i)).toBeInTheDocument(); });
  it('Challenges renders', async () => { renderAt(<Challenges />, '/challenges'); expect((await screen.findAllByText(/Contests/i)).length).toBeGreaterThan(0); });
  it('ChallengeRoom renders', async () => { renderAt(<ChallengeRoom />, '/challenges/1'); expect(await screen.findByText(/No problems linked/i)).toBeInTheDocument(); });
  it('Settings renders', async () => { renderAt(<Settings />, '/settings'); expect(await screen.findByText(/Profile information/i)).toBeInTheDocument(); });
});
