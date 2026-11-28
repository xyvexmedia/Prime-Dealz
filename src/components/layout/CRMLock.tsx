"use client";

import React, { useState } from "react";
import { Delete, Lock, ShieldCheck } from "lucide-react";

const STORAGE_PIN_KEY = "prime-dealz-crm-pin";
export const DEFAULT_CRM_PIN = "1234";

export function getStoredPin(): string {
  if (typeof window === "undefined") return DEFAULT_CRM_PIN;
  return localStorage.getItem(STORAGE_PIN_KEY) || DEFAULT_CRM_PIN;
}

export function setStoredPin(newPin: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_PIN_KEY, newPin);
}

export function isCustomPinSet(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(localStorage.getItem(STORAGE_PIN_KEY));
}

interface CRMLockProps {
  onUnlock: () => void;
}

export function CRMLock({ onUnlock }: CRMLockProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [hasCustomPin] = useState(() => isCustomPinSet());

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError("");
    if (next.length === 4) {
      verifyPin(next);
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError("");
  };

  const verifyPin = (candidate: string) => {
    if (candidate === getStoredPin()) {
      setError("");
      onUnlock();
    } else {
      setError("Incorrect PIN. Please try again.");
      setPin("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4) {
      setError("Enter your 4-digit PIN.");
      return;
    }
    verifyPin(pin);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Prime Dealz CRM Lock Screen"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-app)] p-4 text-[var(--text-primary)]"
    >
      <div className="w-full max-w-sm rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-xl">
        {/* Brand & Lock Header */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f5efe9] p-2 shadow-xs">
            <img
              src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.png`}
              alt="Prime Dealz"
              className="h-full w-full object-contain"
            />
            <span className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#141414] text-white shadow-sm">
              <Lock className="h-3.5 w-3.5" />
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            Prime Dealz CRM Locked
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Enter your 4-digit partner PIN to continue
          </p>
        </div>

        {/* PIN Dots + Hidden/Direct Keyboard Input */}
        <form onSubmit={handleSubmit} className="mt-6">
          <div className="flex justify-center gap-3">
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl border text-lg font-bold transition-all ${
                    filled
                      ? "border-[#141414] bg-[#141414] text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)]"
                  }`}
                >
                  {filled ? "•" : ""}
                </div>
              );
            })}
          </div>

          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "").slice(0, 4);
              setPin(val);
              setError("");
              if (val.length === 4) {
                verifyPin(val);
              }
            }}
            placeholder="Type 4-digit PIN"
            aria-label="Enter 4-digit CRM PIN"
            autoFocus
            className="mt-4 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-center text-sm tracking-[0.35em] outline-none focus:border-[#141414]"
          />

          {error && (
            <p className="mt-2.5 text-center text-xs font-medium text-rose-600">
              {error}
            </p>
          )}

          {/* Touch Keypad */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className="flex h-12 items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] text-base font-semibold transition-colors hover:bg-[var(--bg-surface-hover)] active:scale-95"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPin("");
                setError("");
              }}
              className="flex h-12 items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigit("0")}
              className="flex h-12 items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] text-base font-semibold transition-colors hover:bg-[var(--bg-surface-hover)] active:scale-95"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Backspace"
              className="flex h-12 items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]"
            >
              <Delete className="h-4 w-4" />
            </button>
          </div>

          <button
            type="submit"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#141414] py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <ShieldCheck className="h-4 w-4" />
            Unlock CRM
          </button>
        </form>

        {!hasCustomPin && (
          <p className="mt-4 text-center text-[11px] text-[var(--text-muted)]">
            Default PIN: <span className="font-semibold">1234</span> • Changeable
            in Admin Profile
          </p>
        )}
      </div>
    </div>
  );
}
