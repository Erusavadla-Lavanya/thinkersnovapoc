import { FormEvent, useState } from "react";
import { Eye, EyeOff, CreditCard, Shield, CheckCircle2, DollarSign } from "lucide-react";
import AuthService from "../services/auth.service";

interface RegisterProps {
  onLogin: () => void;
}

export default function Register({ onLogin }: RegisterProps) {
  const [companyName, setCompanyName] = useState("");
  const [domain, setDomain] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Subscription and payment states
  const [plan, setPlan] = useState<"basic" | "standard" | "premium">("basic");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!companyName.trim()) {
      setError("Company name is required.");
      return;
    }

    if (!domain.trim()) {
      setError("Domain name is required (e.g. acme.com).");
      return;
    }

    if (!email.trim()) {
      setError("Admin email is required.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    // Validate payment if Standard or Premium is chosen
    if (plan !== "basic") {
      if (!cardName.trim()) {
        setError("Cardholder name is required.");
        return;
      }
      const cleanCard = cardNumber.replace(/\s+/g, "");
      if (cleanCard.length < 16 || isNaN(Number(cleanCard))) {
        setError("Please enter a valid 16-digit credit card number.");
        return;
      }
      if (!cardExpiry.includes("/") || cardExpiry.length < 5) {
        setError("Please enter card expiry in MM/YY format.");
        return;
      }
      if (cardCvv.length < 3 || isNaN(Number(cardCvv))) {
        setError("Please enter a valid 3-digit CVV.");
        return;
      }
    }

    try {
      setLoading(true);
      if (plan !== "basic") {
        setPaymentProcessing(true);
        // Demo only: no payment gateway is connected, nothing is charged
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setPaymentProcessing(false);
      }

      await AuthService.register({
        companyName,
        domain,
        adminEmail: email,
        password,
        subscriptionPlan: plan,
      });

      setMessage(
        plan === "basic"
          ? "Self-registration submitted successfully! Your free tenant account status is pending approval."
          : `Self-registration submitted! Your ${plan} plan is registered (demo – no payment was taken). A Super Admin will review and activate your company account.`
      );
      
      // Clear fields on success
      setCompanyName("");
      setDomain("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setCardName("");
      setCardNumber("");
      setCardExpiry("");
      setCardCvv("");
    } catch (err: any) {
      setError(err.message || "Unable to register.");
    } finally {
      setLoading(false);
      setPaymentProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--app-bg)] text-slate-900 p-6 w-full">
      <div className="auth-card w-full max-w-2xl p-7 sm:p-9">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[10px] bg-primary/10 text-primary text-lg font-bold">
            H
          </div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">
            Tenant Registration
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Configure your enterprise workspace & admin details
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-6">
          {/* Base Info Grid */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-slate-800 mb-1.5">Company Name</label>
              <input
                type="text"
                placeholder="Acme Corp"
                className="hrms-input"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-800 mb-1.5">Company Domain</label>
              <input
                type="text"
                placeholder="acme.com"
                className="hrms-input"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-slate-800 mb-1.5">Admin Email Address</label>
            <input
              type="email"
              placeholder="admin@yourcompany.com"
              className="hrms-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-slate-800 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 8 characters"
                  className="hrms-input !pr-12"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-800 mb-1.5">Confirm Password</label>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Confirm password"
                className="hrms-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          {/* Plan Selection Cards */}
          <div className="space-y-3 pt-3 border-t border-[var(--border)]">
            <label className="block text-[13px] font-semibold text-slate-800 mb-1.5">Select Subscription Plan</label>
            <div className="grid gap-4 sm:grid-cols-3">
              {/* Basic Plan */}
              <div
                onClick={() => setPlan("basic")}
                className={`p-4 rounded-xl border-2 cursor-pointer transition select-none flex flex-col justify-between ${
                  plan === "basic" ? "border-primary bg-primary/5" : "border-[var(--border)] bg-white hover:border-slate-300"
                }`}
              >
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Basic Plan</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Attendance & Leave portals only.</p>
                </div>
                <div className="mt-4 flex items-baseline">
                  <span className="text-xl font-extrabold text-slate-900">Free</span>
                </div>
              </div>

              {/* Standard Plan */}
              <div
                onClick={() => setPlan("standard")}
                className={`p-4 rounded-xl border-2 cursor-pointer transition select-none flex flex-col justify-between ${
                  plan === "standard" ? "border-primary bg-primary/5" : "border-[var(--border)] bg-white hover:border-slate-300"
                }`}
              >
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Standard</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Attendance, Leave & Basic Payroll.</p>
                </div>
                <div className="mt-4 flex items-baseline">
                  <span className="text-xl font-extrabold text-slate-900">$19</span>
                  <span className="text-[11px] text-slate-500 ml-1">/mo</span>
                </div>
              </div>

              {/* Premium Plan */}
              <div
                onClick={() => setPlan("premium")}
                className={`p-4 rounded-xl border-2 cursor-pointer transition select-none flex flex-col justify-between ${
                  plan === "premium" ? "border-primary bg-primary/5" : "border-[var(--border)] bg-white hover:border-slate-300"
                }`}
              >
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Premium</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Full suite with maximum access & support.</p>
                </div>
                <div className="mt-4 flex items-baseline">
                  <span className="text-xl font-extrabold text-slate-900">$49</span>
                  <span className="text-[11px] text-slate-500 ml-1">/mo</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Section (Rendered for Standard / Premium plans) */}
          {plan !== "basic" && (
            <div className="p-5 bg-slate-50 border border-[var(--border)] rounded-xl space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-[var(--border)] pb-2">
                <CreditCard className="text-primary" size={16} />
                Payment Information ({plan === "standard" ? "$19.00" : "$49.00"}/month)
                <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-amber-800">
                  Demo – no charge
                </span>
              </h3>
              <div role="note" className="rounded-[10px] border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
                Demo mode: no payment is taken. Use any test card number (for example 4111 1111 1111 1111). Card details are not sent or stored.
              </div>
              
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    className="hrms-input !py-2"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                  />
                </div>
                
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Card Number</label>
                  <input
                    type="text"
                    maxLength={19}
                    placeholder="4111 2222 3333 4444"
                    className="hrms-input !py-2 font-mono"
                    value={cardNumber}
                    onChange={(e) => {
                      // Add card spacing formatting automatically
                      const v = e.target.value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
                      const matches = v.match(/\d{4,16}/g);
                      const match = (matches && matches[0]) || "";
                      const parts = [];

                      for (let i = 0, len = match.length; i < len; i += 4) {
                        parts.push(match.substring(i, i + 4));
                      }

                      if (parts.length > 0) {
                        setCardNumber(parts.join(" "));
                      } else {
                        setCardNumber(v);
                      }
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">Expiry Date</label>
                    <input
                      type="text"
                      maxLength={5}
                      placeholder="MM/YY"
                      className="hrms-input !py-2 font-mono text-center"
                      value={cardExpiry}
                      onChange={(e) => {
                        let v = e.target.value.replace(/[^0-9/]/g, "");
                        if (v.length === 2 && !v.includes("/")) {
                          v += "/";
                        }
                        setCardExpiry(v);
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">CVV Code</label>
                    <input
                      type="password"
                      maxLength={3}
                      placeholder="123"
                      className="hrms-input !py-2 font-mono text-center"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/[^0-9]/g, ""))}
                    />
                  </div>
                </div>
              </div>
              
              <div className="text-[11px] text-slate-500 flex items-start gap-1">
                <Shield size={12} className="text-emerald-500 shrink-0 mt-0.5" />
                <span>Online payments are not enabled yet. No card is charged now, and no recurring charges are set up.</span>
              </div>
            </div>
          )}

          {message && (
            <div className="rounded-[10px] bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-700 border border-emerald-200 flex items-start gap-2">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="rounded-[10px] bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700 border border-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || paymentProcessing}
            className="hrms-btn-primary w-full !py-3"
          >
            {paymentProcessing
              ? "Processing..."
              : loading
              ? "Registering Tenant..."
              : plan === "basic"
              ? "Submit Free Registration"
              : "Complete Registration (Demo – no charge)"}
          </button>
        </form>

        <div className="mt-6 text-center text-slate-500 text-[13px]">
          Already have an account?
          <button
            onClick={onLogin}
            className="ml-1 font-semibold text-primary hover:opacity-80"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
}