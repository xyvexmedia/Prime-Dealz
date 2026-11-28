"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ClipboardList,
  Download,
  FileText,
  Home,
  IndianRupee,
  LogOut,
  Moon,
  RotateCcw,
  Search,
  Sun,
  UserCheck,
  Users,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import {
  KERALA_DISTRICTS,
  LEAD_QUALITIES,
  PROPERTY_STATUSES,
} from "@/lib/constants";
import { Modal } from "@/components/ui/Modal";
import { CRMLogin } from "@/components/layout/CRMLogin";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";
import type { KeralaDistrict, LeadQuality, PropertyStatus } from "@/types/crm";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/properties", label: "Properties", icon: Building2 },
  { href: "/agents", label: "Agents", icon: UserCheck },
  { href: "/enquiries", label: "Enquiries", icon: ClipboardList },
  { href: "/finance", label: "Finance", icon: IndianRupee },
  { href: "/notepad", label: "Notepad", icon: FileText },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    currentUser,
    buyers,
    sellers,
    properties,
    filters,
    setFilters,
    resetFilters,
  } = useCRM();
  const [renderedTheme, setRenderedTheme] = useState<"light" | "dark">("light");
  const [profileOpen, setProfileOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [supabaseStatus, setSupabaseStatus] = useState<
    "checking" | "connected" | "disconnected"
  >("checking");
  const [installPrompt, setInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  } | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecked(true);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setAuthChecked(true);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession);
        setAuthChecked(true);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const checkSupabase = async () => {
      if (!isSupabaseConfigured || !supabase) {
        if (active) setSupabaseStatus("disconnected");
        return;
      }
      try {
        const { error } = await supabase
          .from("properties")
          .select("id", { count: "exact", head: true });
        if (active) {
          setSupabaseStatus(error ? "disconnected" : "connected");
        }
      } catch {
        if (active) setSupabaseStatus("disconnected");
      }
    };
    checkSupabase();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register(`${basePath}/sw.js`)
        .catch(() => undefined);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(
        e as unknown as {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
        }
      );
    };
    const onAppInstalled = () => setInstallPrompt(null);

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  const handleSignOut = async () => {
    setProfileOpen(false);
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
  };

  useEffect(() => {
    const resolveTheme = () => {
      const meta = document.querySelector<HTMLMetaElement>(
        'meta[name="color-scheme"]'
      );
      const stored = meta?.content;
      if (stored === "dark") return "dark";
      if (stored === "light") return "light";
      return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    };

    setRenderedTheme(resolveTheme());

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMqChange = () => setRenderedTheme(resolveTheme());
    mq.addEventListener("change", onMqChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        const meta = document.querySelector<HTMLMetaElement>(
          'meta[name="color-scheme"]'
        );
        if (meta) meta.content = e.newValue ?? "light dark";
        setRenderedTheme(resolveTheme());
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      mq.removeEventListener("change", onMqChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggleColorScheme = () => {
    const target = renderedTheme === "dark" ? "light" : "dark";
    const systemPrefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const systemTheme = systemPrefersDark ? "dark" : "light";
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]'
    );

    try {
      if (target === systemTheme) {
        localStorage.removeItem("color-scheme");
        if (meta) meta.content = "light dark";
      } else {
        localStorage.setItem("color-scheme", target);
        if (meta) meta.content = target;
      }
    } catch {
      if (meta) meta.content = target;
    }
    setRenderedTheme(target);
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.district !== "All" ||
    filters.leadQuality !== "All" ||
    filters.propertyStatus !== "All" ||
    filters.minCents !== "" ||
    filters.maxCents !== "";

  if (!authChecked) {
    return <div className="min-h-screen bg-[var(--bg-app)]" />;
  }

  if (!session) {
    return <CRMLogin />;
  }

  if (!authChecked) {
    return <div className="min-h-screen bg-[var(--bg-app)]" />;
  }

  if (!session) {
    return <CRMLogin />;
  }

  return (
    <div className="print-container min-h-screen bg-[var(--bg-app)]">
      <div className="print-container flex min-h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)]">
        {/* Slim Left Icon Rail (Sticky & Top-aligned) */}
        <aside className="no-print sticky top-0 hidden h-screen w-20 shrink-0 flex-col items-center justify-between bg-[var(--bg-rail)] py-5 lg:flex">
          <div className="flex flex-col items-center gap-6">
            {/* Top Brand Mark */}
            <Link
              href="/dashboard"
              title="Prime Dealz CRM"
              className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 shadow-xs transition-transform hover:scale-105"
            >
              <img
                src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.png`}
                alt="Prime Dealz Logo"
                className="h-full w-full object-contain"
              />
            </Link>

            {/* Navigation Icons neatly at the top */}
            <nav
              className="flex flex-col items-center gap-2.5"
              aria-label="Main navigation"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.href);
                if (!authChecked) {
    return <div className="min-h-screen bg-[var(--bg-app)]" />;
  }

  if (!session) {
    return <CRMLogin />;
  }

  return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition-all duration-200 ${
                      active
                        ? "bg-[#141414] text-white shadow-sm"
                        : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </Link>
                );
              })}
            </nav>
          </div>

        {/* Bottom Sign Out, Theme Toggle & Admin Avatar */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            aria-label="Sign Out"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <LogOut className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleColorScheme}
            aria-label={
              renderedTheme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {renderedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            title="Admin Profile"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#dcd5f9] text-xs font-bold text-[#141414] ring-2 ring-white transition-transform hover:scale-105"
          >
            {currentUser.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Pill Search & Filter Header */}
        <header className="no-print sticky top-0 z-30 bg-[var(--bg-app)]/95 px-4 py-3.5 backdrop-blur-xs lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <Link
              href="/dashboard"
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-xs lg:hidden"
            >
              <img
                src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.png`}
                alt="Prime Dealz"
                className="h-full w-full object-contain"
              />
            </Link>
            <div className="relative min-w-[200px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={filters.search}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value }))
                }
                placeholder="Search Name, Phone, PROP-ID, or Location..."
                aria-label="Global search"
                className="w-full rounded-full bg-[var(--bg-surface-muted)] py-2 pl-10 pr-4 text-sm outline-none transition-colors focus:ring-2 focus:ring-[#141414]/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by Kerala District"
                value={filters.district}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    district: e.target.value as KeralaDistrict | "All",
                  }))
                }
                className="shrink-0 whitespace-nowrap rounded-full bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs font-medium outline-none"
              >
                <option value="All">All 14 Districts</option>
                {KERALA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Lead Quality"
                value={filters.leadQuality}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    leadQuality: e.target.value as LeadQuality | "All",
                  }))
                }
                className="hidden shrink-0 whitespace-nowrap rounded-full bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs font-medium outline-none sm:block"
              >
                <option value="All">All Qualities</option>
                {LEAD_QUALITIES.map((q) => (
                  <option key={q} value={q}>
                    {q} Lead
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Property Status"
                value={filters.propertyStatus}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    propertyStatus: e.target.value as PropertyStatus | "All",
                  }))
                }
                className="hidden shrink-0 whitespace-nowrap rounded-full bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs font-medium outline-none md:block"
              >
                <option value="All">All Property Status</option>
                {PROPERTY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-full bg-[#141414] px-3 py-2 text-xs font-medium text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}

              {installPrompt && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs hover:opacity-90"
                >
                  <Download className="h-3.5 w-3.5" />
                  Install App
                </button>
              )}

              <span
                title={
                  supabaseStatus === "connected"
                    ? "Supabase database connected"
                    : supabaseStatus === "checking"
                      ? "Checking Supabase connection..."
                      : "Supabase offline — using local storage"
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                  supabaseStatus === "connected"
                    ? "bg-[#bcebd7] text-[#103827]"
                    : supabaseStatus === "checking"
                      ? "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
                      : "bg-[#f6c8cc] text-[#5c161d]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    supabaseStatus === "connected"
                      ? "bg-emerald-600"
                      : supabaseStatus === "checking"
                        ? "bg-amber-500"
                        : "bg-rose-600"
                  }`}
                />
                {supabaseStatus === "connected"
                  ? "Supabase Connected"
                  : supabaseStatus === "checking"
                    ? "Connecting..."
                    : "Offline"}
              </span>

              <button
                type="button"
                onClick={handleSignOut}
                title="Sign Out"
                aria-label="Sign Out"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:hidden"
              >
                <LogOut className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dcd5f9] text-xs font-bold text-[#141414] lg:hidden"
                aria-label="Open Admin Profile"
              >
                {currentUser.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pb-24 pt-2 lg:px-8 lg:pb-8">
          {children}
        </main>
      </div>
    </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#141414] p-1.5 shadow-lg lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium ${
                active ? "bg-white text-[#141414]" : "text-neutral-300"
              }`}
            >
              <Icon className="h-4 w-4" />
              {active && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Admin Profile Modal */}
      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Prime Dealz — Admin Account"
        subtitle="Shared Login for 4 Company Partners"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4 rounded-2xl bg-[#f4eee7] p-4 text-[#141414]">
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-white p-1.5">
              <img
                src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.png`}
                alt="Prime Dealz"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Prime Dealz</h2>
              <p className="text-xs text-[#6b655e]">
                4 Partners • Shared Admin Login • Kochi HQ, Kerala
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-[var(--bg-surface-muted)] p-3">
              <span className="text-[var(--text-secondary)]">Phone</span>
              <p className="mt-1 font-semibold">{currentUser.phone}</p>
            </div>
            <div className="rounded-2xl bg-[var(--bg-surface-muted)] p-3">
              <span className="text-[var(--text-secondary)]">Email</span>
              <p className="mt-1 font-semibold">{currentUser.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center text-[#141414]">
            <div className="rounded-2xl bg-[#f6c8cc] p-3">
              <p className="text-xl font-bold">{buyers.length}</p>
              <p className="text-[11px] font-medium">Buyers</p>
            </div>
            <div className="rounded-2xl bg-[#f9d9b8] p-3">
              <p className="text-xl font-bold">{sellers.length}</p>
              <p className="text-[11px] font-medium">Sellers</p>
            </div>
            <div className="rounded-2xl bg-[#bcebd7] p-3">
              <p className="text-xl font-bold">{properties.length}</p>
              <p className="text-[11px] font-medium">Properties</p>
            </div>
          </div>

          {/* Signed-in Session & Sign Out */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
            <div className="min-w-0">
              <h3 className="text-xs font-semibold">Signed In</h3>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                {session.user.email || currentUser.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#141414] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
