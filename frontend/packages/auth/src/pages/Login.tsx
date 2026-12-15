import LoginForm from "../components/LoginForm";
import logo from "../assets/aithinkers-logo.png";

interface LoginProps {
  onRegister: () => void;
  onForgotPassword: () => void;
}

// Layout from the AiThinkers HRMS design (screen "4 · Login").
export default function Login({ onRegister, onForgotPassword }: LoginProps) {
  return (
    <div className="flex min-h-[calc(100vh-3rem)] w-full flex-col items-center justify-center py-8">
      <img src={logo} alt="AiThinkers" className="mb-6 h-12 w-auto object-contain select-none" />

      <div className="w-full max-w-[460px] rounded-2xl border border-[var(--border)] bg-white px-8 py-9 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)] sm:px-9">
        <LoginForm onRegister={onRegister} onForgotPassword={onForgotPassword} />
      </div>

      <p className="mt-7 text-center text-[14px] text-slate-500">New employee? Ask your company admin for your sign-in details.</p>
    </div>
  );
}
