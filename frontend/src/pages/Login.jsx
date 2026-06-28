import { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(email.trim(), password);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Invalid authentication signature matches.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-canvas flex flex-col justify-center items-center px-4">
      {/* 🏢 Top Brand Flag Marker with Static PNG Logo */}
      <div className="mb-8 flex flex-col items-center text-center">
        <span className="text-[12px] uppercase font-medium-ledger tracking-caption-wide text-driftwood block mb-2">
          Accounting Platform
        </span>

        {/* Horizontal Alignment Layout for Logo + Text */}
        <div className="flex items-center gap-3">
          <img
            src="/Logo.png"
            alt="BillSync Logo"
            className="w-10 h-10 rounded-xl object-contain shrink-0 shadow-xs bg-white p-0.5"
            onError={(e) => {
              e.target.src = "/favicon.png";
            }}
          />
          <h1 className="text-[36px] font-semibold-ledger tracking-display-tight text-espresso leading-none">
            BillSync<span className="text-amber-signal">.</span>
          </h1>
        </div>
      </div>

      {/* Main Ledger Card Container */}
      <div className="w-full max-w-[400px] bg-pure-paper border border-linen-border rounded-[8px] p-8 shadow-ledger-sm">
        <div className="mb-6">
          <h2 className="text-[20px] font-semibold-ledger tracking-heading-tight text-espresso mb-2">
            Open Ledger Session
          </h2>
          <p className="text-[14px] font-regular text-bark">
            Enter your access credentials to initialize your workspace records.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-cream-canvas border-l-2 border-terracotta rounded-[4px]">
            <p className="text-[12px] text-espresso font-medium-ledger">
              {error}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
              Corporate Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 text-[14px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors font-regular"
              placeholder="operator@ultimatecoder.in"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium-ledger text-espresso tracking-caption-wide uppercase mb-1.5">
              Secure Security Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 text-[14px] text-espresso bg-pure-paper border border-linen-border rounded-[8px] focus:outline-none focus:border-burnished-gold transition-colors font-regular"
              placeholder="••••••••"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 bg-amber-signal hover:bg-burnished-gold text-espresso font-medium-ledger text-[16px] rounded-[8px] shadow-ledger-cta focus:outline-none transition-all flex items-center justify-center cursor-pointer"
            >
              {isSubmitting ? "Verifying Signature..." : "Access Dashboard"}
            </button>
          </div>
        </form>
      </div>

      {/* Footer Support Signal Accent */}
      <div className="mt-6">
        <p className="text-[12px] text-driftwood">
          System Support:{" "}
          <a
            href="mailto:mail@ultimatecoder.in"
            className="text-bark underline hover:text-espresso"
          >
            mail@ultimatecoder.in
          </a>
        </p>
      </div>
    </div>
  );
};

export default Login;
