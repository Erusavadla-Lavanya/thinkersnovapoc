import { useState, useEffect } from "react";
import { Eye, EyeOff, Mail, Lock, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import AuthService from "../services/auth.service";

interface LoginFormProps {
  onForgotPassword: () => void;
  onRegister?: () => void;
}

export default function LoginForm({ onForgotPassword, onRegister }: LoginFormProps) {
  const [email, setEmail] = useState(() => localStorage.getItem("hrms.rememberEmail") || "");
  const [rememberMe, setRememberMe] = useState(() => !!localStorage.getItem("hrms.rememberEmail"));
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const handleAuthError = (e: any) => {
      setError(e.detail || "User is not authorized");
    };
    window.addEventListener("hrms:auth-error", handleAuthError);
    return () => {
      window.removeEventListener("hrms:auth-error", handleAuthError);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }

    if (!password.trim()) {
      setError("Password is required.");
      return;
    }

    try {
      if (rememberMe) {
        localStorage.setItem("hrms.rememberEmail", email.trim());
      } else {
        localStorage.removeItem("hrms.rememberEmail");
      }
      setLoading(true);
      await AuthService.login({ email, password });
    } catch (err: any) {
      setError(err.message || "Unable to login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="text-left">
        <h1 className="text-[26px] font-bold tracking-tight text-slate-900">Welcome back</h1>
        <p className="mt-1 text-[14.5px] text-slate-500">Sign in to your HRMS workspace</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-2 block text-[14px] font-medium text-slate-800">
            Work Email
          </label>
          <div className="relative">
            <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-700" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              className="hrms-input !h-12 !rounded-[10px] !pl-11 !text-[14.5px]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="mb-2 block text-[14px] font-medium text-slate-800">
            Password
          </label>
          <div className="relative">
            <Lock size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-700" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your Password"
              className="hrms-input !h-12 !rounded-[10px] !pl-11 !pr-12 !text-[14.5px]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-700 hover:text-slate-900"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <div className="mt-2 text-right">
            <button
              type="button"
              onClick={onForgotPassword}
              className="text-[13px] font-medium text-primary hover:underline"
            >
              Forgot password?
            </button>
          </div>
        </div>

        <label className="flex w-fit cursor-pointer items-center gap-2.5 text-[14px] text-slate-700">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-[18px] w-[18px] rounded border-slate-300 accent-[var(--primary)]"
          />
          Remember my email
        </label>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700">
            <AlertCircle size={16} className="mt-px shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" disabled={loading} className="hrms-btn-primary w-full !h-12 !rounded-[10px] !text-[15px] !font-medium">
          {loading ? <Loader2 size={17} className="animate-spin" /> : <ArrowRight size={17} />}
          {loading ? "Signing In..." : "Sign In"}
        </button>
      </form>

      {onRegister && (
        <p className="mt-6 text-center text-[14px] text-slate-400">
          New company?{" "}
          <button type="button" onClick={onRegister} className="font-medium text-primary hover:underline">
            Register your workspace
          </button>
        </p>
      )}
    </div>
  );
}
