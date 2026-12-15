import { FormEvent, useState } from "react";
import { Eye, EyeOff, Lock, Mail, KeyRound, ArrowLeft, ArrowRight, Check, Loader2, MailCheck } from "lucide-react";
import logo from "../assets/aithinkers-logo.png";

const PASSWORD_RULES = [
  { label: "8+ characters", test: (p: string) => p.length >= 8 },
  { label: "Uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "Number", test: (p: string) => /[0-9]/.test(p) },
  { label: "Special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];
const STRENGTH = [
  { label: "Very weak", color: "#ef4444" },
  { label: "Very weak", color: "#ef4444" },
  { label: "Weak", color: "#f97316" },
  { label: "Fair", color: "#eab308" },
  { label: "Strong", color: "#22c55e" },
  { label: "Very strong", color: "#16a34a" },
];
import AuthService from "../services/auth.service";

interface ForgotPasswordProps {
  onBackToLogin: () => void;
}

export default function ForgotPassword({
  onBackToLogin,
}: ForgotPasswordProps) {
  const [step, setStep] = useState<1 | 2>(1);

  const [email, setEmail] = useState("");

  const [code, setCode] = useState("");

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  const sendCode = async (
    e: FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    setLoading(true);

    setError("");

    try {
      await AuthService.forgotPassword(email);

      setMessage(
        "Verification code sent to your email."
      );

      setStep(2);
    } catch (err: any) {
      setError(
        err.message ||
          "Unable to send verification code."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (
    e: FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await AuthService.confirmForgotPassword(
        email,
        code,
        password,
      );

      setMessage(
        "Password changed successfully."
      );

      setTimeout(() => {
        onBackToLogin();
      }, 1500);
    } catch (err: any) {
      setError(
        err.message ||
          "Unable to reset password."
      );
    } finally {
      setLoading(false);
    }
  };

  const passed = PASSWORD_RULES.filter((r) => r.test(password)).length;
  const strength = STRENGTH[passed];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--app-bg)] p-6 w-full">
      <img src={logo} alt="AiThinkers" className="mb-6 h-10 w-auto object-contain select-none" />

      <div className="auth-card w-[420px] max-w-full p-7">
        <div className={`hrms-icon-tile !h-10 !w-10 ${step === 1 ? "bg-amber-50 text-amber-500" : "bg-primary/10 text-primary"}`}>
          {step === 1 ? <Lock size={19} /> : <MailCheck size={19} />}
        </div>

        <h1 className="mt-4 text-[22px] font-bold tracking-tight text-slate-900">
          {step === 1 ? "Reset your password" : "Check your inbox"}
        </h1>
        <p className="mt-1 text-[13px] text-slate-500">
          {step === 1 ? (
            "Enter your work email — we'll send you a verification code."
          ) : (
            <>
              Code sent to <span className="font-semibold text-slate-800">{email}</span>. Enter it below with your new password.
            </>
          )}
        </p>

        {step === 1 && (
          <form onSubmit={sendCode} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="fp-email" className="mb-1.5 block text-[13px] font-semibold text-slate-800">Work Email</label>
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  id="fp-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  className="hrms-input !pl-10"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <p className="mt-1.5 text-[11.5px] text-slate-400">We'll email a one-time verification code.</p>
            </div>

            <button type="submit" disabled={loading || !email.trim()} className="hrms-btn-primary w-full">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
              {loading ? "Sending..." : "Send Verification Code"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={resetPassword} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="fp-code" className="mb-1.5 block text-[13px] font-semibold text-slate-800">Verification Code</label>
              <div className="relative">
                <KeyRound size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  id="fp-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter the code from your email"
                  className="hrms-input !pl-10 tracking-widest"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="fp-password" className="mb-1.5 block text-[13px] font-semibold text-slate-800">New Password</label>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  id="fp-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create strong password"
                  className="hrms-input !pl-10 !pr-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {password && (
                <>
                  <div className="mt-2.5 grid grid-cols-5 gap-1.5" aria-hidden="true">
                    {PASSWORD_RULES.map((_, idx) => (
                      <div
                        key={idx}
                        className="h-1 rounded-full"
                        style={{ background: idx < passed ? strength.color : "#e2e8f0" }}
                      />
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11.5px] font-medium" style={{ color: strength.color }}>{strength.label}</p>
                </>
              )}

              <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 rounded-[10px] border border-[var(--border)] bg-slate-50 px-3 py-2.5">
                {PASSWORD_RULES.map((rule) => {
                  const ok = rule.test(password);
                  return (
                    <div key={rule.label} className={`flex items-center gap-1.5 text-[11.5px] ${ok ? "text-emerald-600" : "text-slate-400"}`}>
                      <Check size={12} strokeWidth={3} />
                      {rule.label}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="fp-confirm" className="mb-1.5 block text-[13px] font-semibold text-slate-800">Confirm Password</label>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  id="fp-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  className="hrms-input !pl-10"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" disabled={loading || !code.trim() || !password} className="hrms-btn-primary w-full">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}

        {message && (
          <div role="status" className="mt-4 rounded-[10px] border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-700">
            {message}
          </div>
        )}

        {error && (
          <div role="alert" className="mt-4 rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={onBackToLogin}
          className="mt-6 flex w-full items-center justify-center gap-1.5 text-[13px] font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={14} />
          Back to Sign In
        </button>
      </div>
    </div>
  );
}
