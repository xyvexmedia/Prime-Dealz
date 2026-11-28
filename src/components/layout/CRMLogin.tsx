"use client";

import React, { useState } from "react";
import { Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export function CRMLogin() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase is not configured.");
      return;
    }

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message);
        }
      } else {
        if (password.length < 6) {
          setError("Password must be at least 6 characters.");
          setLoading(false);
          return;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim() || email.trim().split("@")[0],
            },
          },
        });
        if (signUpError) {
          setError(signUpError.message);
        } else if (!data.session) {
          setInfo(
            "Account created! Please check your email to confirm, then sign in."
          );
          setMode("signin");
        }
      }
    } catch {
      setError("Unable to reach Supabase. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Prime Dealz CRM Login"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-app)] p-4 text-[var(--text-primary)]"
    >
      <div className="w-full max-w-sm rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-xl">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f5efe9] p-2 shadow-xs">
            <img
              src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.png`}
              alt="Prime Dealz"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Prime Dealz CRM</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {mode === "signin"
              ? "Sign in with your partner account"
              : "Create a partner account"}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 rounded-full bg-[var(--bg-surface-muted)] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError("");
              setInfo("");
            }}
            className={`rounded-full py-2 transition-colors ${
              mode === "signin"
                ? "bg-[#141414] text-white"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError("");
              setInfo("");
            }}
            className={`rounded-full py-2 transition-colors ${
              mode === "signup"
                ? "bg-[#141414] text-white"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Partner name"
                className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm outline-none focus:border-[#141414]"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Email
            </label>
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              placeholder="partner@primedealz.in"
              className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm outline-none focus:border-[#141414]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                placeholder="Enter password"
                className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] py-2.5 pl-4 pr-10 text-sm outline-none focus:border-[#141414]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-center text-xs font-medium text-rose-600">
              {error}
            </p>
          )}
          {info && (
            <p className="text-center text-xs font-medium text-emerald-600">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#141414] py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {mode === "signin" ? (
              <>
                <LogIn className="h-4 w-4" />
                {loading ? "Signing in..." : "Sign In"}
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                {loading ? "Creating account..." : "Create Account"}
              </>
            )}
          </button>
        </form>

        <div className="mt-5 flex justify-center">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
              isSupabaseConfigured
                ? "bg-[#bcebd7] text-[#103827]"
                : "bg-[#f6c8cc] text-[#5c161d]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isSupabaseConfigured ? "bg-emerald-600" : "bg-rose-600"
              }`}
            />
            {isSupabaseConfigured
              ? "Supabase Auth Ready"
              : "Supabase Not Configured"}
          </span>
        </div>
      </div>
    </div>
  );
}
