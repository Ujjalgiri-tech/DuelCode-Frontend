import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { authService } from "../../services/authService";
import { API_BASE } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Alert } from "../../components/common/EmptyState";
import { Logo } from "../../components/common/Logo";
import { Mail, Lock, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const redirectTo = location.state?.from?.pathname || "/dashboard";

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({});
    setServerError("");
  };

  const validate = () => {
    const e = {};
    if (!form.identifier.trim()) e.identifier = "Email or username is required";
    if (!form.password) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return; // no duplicate attempts
    if (!validate()) return;
    setLoading(true);
    setServerError("");
    try {
      const res = await authService.login({ identifier: form.identifier.trim(), password: form.password });
      login(res);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const fieldErrors = err.fieldErrors || {};
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
      setServerError(err.message || "Login failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const googleHref = `${API_BASE}/oauth2/authorization/google`;

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Logo />
            </div>
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <p className="text-sm text-text">Sign in to your account</p>
          </CardHeader>
          <CardContent>
            {serverError && <Alert type="error" className="mb-4">{serverError}</Alert>}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                id="identifier"
                label="Email or username"
                name="identifier"
                type="text"
                autoComplete="username"
                value={form.identifier}
                onChange={handleChange}
                placeholder="you@example.com or username"
                error={errors.identifier || errors.emailOrUsername}
                required
                leftIcon={<Mail size={18} strokeWidth={1.5} />}
              />
              <Input
                id="password"
                label="Password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Your password"
                error={errors.password}
                required
                leftIcon={<Lock size={18} strokeWidth={1.5} />}
              />
              <Button type="submit" variant="primary" className="w-full" loading={loading}>
                Sign in <ArrowRight size={18} />
              </Button>
            </form>
            <div className="mt-4">
              <div className="relative my-3" aria-hidden="true">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                <div className="relative flex justify-center text-xs"><span className="bg-surface px-2 text-sub">or</span></div>
              </div>
              <Button type="button" variant="outline" className="w-full" onClick={() => { window.location.href = googleHref; }}>
                <GoogleIcon /> Continue with Google
              </Button>
            </div>
            <p className="text-sm text-text text-center mt-4">
              Don't have an account?{" "}
              <Link to="/register" className="text-accent font-medium hover:underline">Create account</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
