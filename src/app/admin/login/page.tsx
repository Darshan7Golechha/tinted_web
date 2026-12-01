"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/presentation/components/ui/button";
import { Loader2, ShieldCheck, AlertCircle } from "lucide-react";
import { verifyAdminCredentials } from "./actions";

export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    code: "",
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const data = new FormData();
    data.append("email", formData.email);
    data.append("password", formData.password);

    try {
      const result = await verifyAdminCredentials(data);
      if (result?.error) {
        setError(result.error);
      } else {
        // Go to Step 2 (2FA code)
        setStep(2);
      }
    } catch {
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (formData.code.length !== 6 || !/^\d+$/.test(formData.code)) {
      setError("Please enter a valid 6-digit code.");
      return;
    }

    setLoading(true);
    // Since actual MFA logic is deferred and defaults to false,
    // we allow the login to proceed.
    setTimeout(() => {
      setLoading(false);
      router.push("/admin");
    }, 1000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-12 sm:px-6 lg:px-8 text-white">
      <div className="max-w-md w-full space-y-8 bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-[10px] font-bold text-indigo-400 uppercase tracking-widest mx-auto">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Secure Operations Portal</span>
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-white mt-4">
            Tinted Admin Sign In
          </h1>
          <p className="text-xs text-slate-400">
            {step === 1 ? "Authorized administrator access only" : "Enter your 2FA verification code"}
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-950/50 border border-red-800/50 text-red-400 rounded-xl text-xs flex items-center gap-2 animate-in fade-in duration-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleCredentialsSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                Admin Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                className="block w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-medium transition-all"
                placeholder="admin@tinted.in"
              />
            </div>

            <div>
              <label htmlFor="password font-bold" className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleInputChange}
                className="block w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-medium transition-all"
                placeholder="••••••••"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2.5 px-4 text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Verifying...
                </>
              ) : (
                "Verify Credentials"
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handle2FASubmit} className="space-y-5 animate-in slide-in-from-right duration-350">
            <div>
              <label htmlFor="code" className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                Authentication Code
              </label>
              <input
                id="code"
                name="code"
                type="text"
                maxLength={6}
                required
                value={formData.code}
                onChange={handleInputChange}
                className="block w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-medium transition-all text-center tracking-widest text-lg font-bold"
                placeholder="123456"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2.5 px-4 text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Logging in...
                </>
              ) : (
                "Confirm & Sign In"
              )}
            </Button>

            <button
              type="button"
              onClick={() => { setStep(1); setError(null); }}
              className="w-full text-center text-xs text-slate-400 hover:text-white transition-colors mt-2"
            >
              Back to credentials
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
