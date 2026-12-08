import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authService } from "../../services/authService";
import { API_BASE } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Alert } from "../../components/common/EmptyState";
import { Logo } from "../../components/common/Logo";
import { Mail, Lock, User, ArrowRight } from "lucide-react";

const EMPTY = { fullName: "", username: "", email: "", password: "", confirmPassword: "" };

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({});
    setServerError("");
  };

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = "Full name is required";
    else if (form.fullName.length > 200) e.fullName = "Full name must not exceed 200 characters";
    if (!form.username.trim()) e.username = "Username is required";
    else if (form.username.trim().length < 3) e.username = "Username must be between 3 and 100 characters";
    else if (form.username.trim().length > 100) e.username = "Username must be between 3 and 100 characters";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email";
    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 6) e.password = "Password must be between 6 and 100 characters";
    else if (form.password.length > 100) e.password = "Password must be between 6 and 100 characters";
    if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!validate()) return;
    setLoading(true);
    setServerError("");
    try {
      const res = await authService.register({
        fullName: form.fullName.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      login(res);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const fieldErrors = err.fieldErrors || {};
      // map backend validation keys onto our fields when names match
      const mapped = { ...fieldErrors };
      if (mapped.emailOrUsername) mapped.identifier = mapped.emailOrUsername;
      setErrors(mapped);
      setServerError(err.message || "Registration failed. Try again.");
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
            <div className="flex items-center justify-center gap-2 mb-4"><Logo /></div>
            <CardTitle className="text-2xl">Create account</CardTitle>
            <p className="text-sm text-text">Join the DuelCode community</p>
          </CardHeader>
          <CardContent>
            {serverError && <Alert type="error" className="mb-4">{serverError}</Alert>}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="fullName" label="Full name" name="fullName" value={form.fullName} onChange={handleChange}
                  placeholder="Jane Doe" error={errors.fullName} required leftIcon={<User size={18} strokeWidth={1.5} />}
                />
                <Input
                  id="username" label="Username" name="username" value={form.username} onChange={handleChange}
                  placeholder="janedoe" error={errors.username} required autoComplete="username"
                />
              </div>
              <Input
                id="email" label="Email" name="email" type="email" value={form.email} onChange={handleChange}
                placeholder="you@example.com" error={errors.email} required autoComplete="email" leftIcon={<Mail size={18} strokeWidth={1.5} />}
              />
              <Input
                id="password" label="Password" name="password" type="password" value={form.password} onChange={handleChange}
                placeholder="At least 6 characters" error={errors.password} required autoComplete="new-password" leftIcon={<Lock size={18} strokeWidth={1.5} />}
              />
              <Input
                id="confirmPassword" label="Confirm password" name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange}
                placeholder="Re-enter password" error={errors.confirmPassword} required autoComplete="new-password" leftIcon={<Lock size={18} strokeWidth={1.5} />}
              />
              <Button type="submit" variant="primary" className="w-full" loading={loading}>
                Create account <ArrowRight size={18} />
              </Button>
            </form>
            <div className="mt-4">
              <div className="relative my-3" aria-hidden="true">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                <div className="relative flex justify-center text-xs"><span className="bg-surface px-2 text-sub">or</span></div>
              </div>
              <Button type="button" variant="outline" className="w-full" onClick={() => { window.location.href = googleHref; }}>
                Continue with Google
              </Button>
            </div>
            <p className="text-sm text-text text-center mt-4">
              Already have an account?{" "}
              <Link to="/login" className="text-accent font-medium hover:underline">Sign in</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
