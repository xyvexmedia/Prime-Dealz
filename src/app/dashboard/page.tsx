"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import {
  formatDateTime,
  formatINR,
  formatLandArea,
  getWhatsAppUrl,
  isToday,
} from "@/lib/utils";
import { LeadQualityBadge, PropertyStatusBadge } from "@/components/ui/Badges";

const ACTIVITY_BARS = [
  { label: "Jul", h1: 28, h2: 22, h3: 18, h4: 14 },
  { label: "Aug", h1: 36, h2: 24, h3: 20, h4: 16 },
  { label: "Sep", h1: 24, h2: 28, h3: 22, h4: 14 },
  { label: "Oct", h1: 32, h2: 26, h3: 24, h4: 18 },
  { label: "Nov", h1: 26, h2: 20, h3: 18, h4: 12 },
  { label: "Dec", h1: 42, h2: 32, h3: 26, h4: 22, highlight: true },
];

export default function DashboardPage() {
  const { buyers, sellers, properties, enquiries, currentUser } = useCRM();
  const [soldPeriod, setSoldPeriod] = useState<"monthly" | "yearly">("monthly");
  const [quickTab, setQuickTab] = useState<"all" | "buyers" | "sellers">("all");
  const [now, setNow] = useState<Date | null>(null);

  React.useEffect(() => {
    setNow(new Date());
  }, []);

  const activeBuyers = buyers.filter(
    (b) => b.status !== "Closed" && b.status !== "Dropped"
  );
  const activeSellers = sellers.filter(
    (s) => s.status !== "Sold" && s.status !== "Dropped"
  );

  const forSaleCount = properties.filter(
    (p) => p.status === "Currently Selling"
  ).length;
  const toBuyCount = properties.filter((p) => p.status === "To Buy").length;

  const soldOutCount = useMemo(() => {
    if (!now) return 0;
    return properties.filter((p) => {
      if (p.status !== "Sold Out") return false;
      const d = new Date(p.soldAt ?? p.createdAt);
      if (soldPeriod === "monthly") {
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      }
      return d.getFullYear() === now.getFullYear();
    }).length;
  }, [properties, soldPeriod, now]);

  const todaysFollowUps = useMemo(() => {
    if (!now) return [];
    const items: {
      id: string;
      name: string;
      phone: string;
      type: "Enquiry" | "Buyer" | "Seller";
      context: string;
      time: string;
      href: string;
    }[] = [];

    enquiries.forEach((e) => {
      if (
        e.status !== "Closed" &&
        e.status !== "Converted" &&
        isToday(e.nextFollowupAt)
      ) {
        items.push({
          id: e.id,
          name: e.enquirerName,
          phone: e.contactNumber,
          type: "Enquiry",
          context: e.generalRequirement || e.source,
          time: e.nextFollowupAt,
          href: "/enquiries",
        });
      }
    });

    buyers.forEach((b) => {
      if (isToday(b.nextFollowupAt)) {
        items.push({
          id: b.id,
          name: b.fullName,
          phone: b.whatsapp || b.phone,
          type: "Buyer",
          context: `${b.propertyType} in ${b.district} (${formatINR(b.budgetMax)})`,
          time: b.nextFollowupAt!,
          href: "/leads",
        });
      }
    });

    sellers.forEach((s) => {
      if (isToday(s.nextFollowupAt)) {
        items.push({
          id: s.id,
          name: s.ownerName,
          phone: s.whatsapp || s.phone,
          type: "Seller",
          context: `${s.areaCents} Cents in ${s.propertyLocation}`,
          time: s.nextFollowupAt!,
          href: "/leads",
        });
      }
    });

    return items.sort(
      (a, b) => new Date(a.time).getTime() - new Date(b.time).getTime()
    );
  }, [enquiries, buyers, sellers, now]);

  const filteredFollowUps = useMemo(() => {
    if (quickTab === "buyers")
      return todaysFollowUps.filter((i) => i.type === "Buyer");
    if (quickTab === "sellers")
      return todaysFollowUps.filter((i) => i.type === "Seller");
    return todaysFollowUps;
  }, [todaysFollowUps, quickTab]);

  const hotLeads = useMemo(
    () => [
      ...buyers
        .filter((b) => b.leadQuality === "Hot")
        .map((b) => ({
          id: b.id,
          name: b.fullName,
          kind: "Buyer" as const,
          district: b.district,
          summary: `${b.propertyType} • ${formatINR(b.budgetMax)}`,
          phone: b.whatsapp || b.phone,
        })),
      ...sellers
        .filter((s) => s.leadQuality === "Hot")
        .map((s) => ({
          id: s.id,
          name: s.ownerName,
          kind: "Seller" as const,
          district: s.district,
          summary: `${s.propertyType} • ${s.areaCents} Cents`,
          phone: s.whatsapp || s.phone,
        })),
    ],
    [buyers, sellers]
  );

  const recentProperties = useMemo(
    () =>
      [...properties]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 4),
    [properties]
  );

  const activeInventoryValue = useMemo(
    () =>
      properties
        .filter(
          (p) => p.status === "Currently Selling" || p.status === "Under Offer"
        )
        .reduce((sum, p) => sum + p.totalPriceInr, 0),
    [properties]
  );

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* LEFT / CENTER EDITORIAL COLUMN */}
      <div className="space-y-6 xl:col-span-8">
        {/* Clean Editorial Heading */}
        <div className="animate-pop-in flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Manage your Kerala
            <br />
            real estate
          </h1>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/leads"
              className="rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              + New Lead
            </Link>
            <Link
              href="/properties"
              className="rounded-full bg-[var(--bg-surface-muted)] px-4 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface-hover)]"
            >
              + New Property
            </Link>
          </div>
        </div>

        {/* Category Pill Strip (Like reference) */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQuickTab("all")}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              quickTab === "all"
                ? "bg-[#141414] text-white"
                : "bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
            }`}
          >
            All ({todaysFollowUps.length})
          </button>
          <button
            type="button"
            onClick={() => setQuickTab("buyers")}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              quickTab === "buyers"
                ? "bg-[#141414] text-white"
                : "bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
            }`}
          >
            Buyers ({activeBuyers.length})
          </button>
          <button
            type="button"
            onClick={() => setQuickTab("sellers")}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              quickTab === "sellers"
                ? "bg-[#141414] text-white"
                : "bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
            }`}
          >
            Sellers ({activeSellers.length})
          </button>
          <Link
            href="/properties"
            className="rounded-full bg-[var(--bg-surface-muted)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            Inventory ({properties.length})
          </Link>
          <Link
            href="/agents"
            className="rounded-full bg-[var(--bg-surface-muted)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            Brokers
          </Link>
        </div>

        {/* 2x2 Pastel KPI Bento Grid (Exact reference palette) */}
        <section aria-label="Key Performance Indicators">
          <h2 className="mb-3 text-sm font-semibold text-[var(--text-secondary)]">
            Overview
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Blush Pink Card */}
            <div className="pastel-card animate-pop-in flex min-h-[146px] flex-col justify-between rounded-3xl bg-gradient-to-br from-[#f6c8cc] to-[#f2b5bb] p-5 text-[#141414]">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold shadow-2xs">
                  Active Leads
                </span>
                <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold shadow-2xs">
                  {activeBuyers.length}B • {activeSellers.length}S
                </span>
              </div>
              <div>
                <div className="text-3xl font-bold tracking-tight">
                  {activeBuyers.length + activeSellers.length}
                </div>
                <p className="mt-0.5 text-xs text-[#141414]/75">
                  Buyers &amp; Sellers in pipeline
                </p>
              </div>
            </div>

            {/* Soft Peach Card */}
            <div className="pastel-card animate-pop-in flex min-h-[146px] flex-col justify-between rounded-3xl bg-gradient-to-br from-[#fad8b4] to-[#f6c99b] p-5 text-[#141414]">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold shadow-2xs">
                  Available for Sale
                </span>
                <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold shadow-2xs">
                  {formatINR(activeInventoryValue)}
                </span>
              </div>
              <div>
                <div className="text-3xl font-bold tracking-tight">
                  {forSaleCount}
                </div>
                <p className="mt-0.5 text-xs text-[#141414]/75">
                  Currently Selling across Kerala
                </p>
              </div>
            </div>

            {/* Soft Lavender Card */}
            <div className="pastel-card animate-pop-in flex min-h-[146px] flex-col justify-between rounded-3xl bg-gradient-to-br from-[#dcd5f9] to-[#cfc4f7] p-5 text-[#141414]">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold shadow-2xs">
                  Marked To Buy
                </span>
                <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold shadow-2xs">
                  Acquisition
                </span>
              </div>
              <div>
                <div className="text-3xl font-bold tracking-tight">
                  {toBuyCount}
                </div>
                <p className="mt-0.5 text-xs text-[#141414]/75">
                  Company purchase targets
                </p>
              </div>
            </div>

            {/* Soft Mint Green Card */}
            <div className="pastel-card animate-pop-in flex min-h-[146px] flex-col justify-between rounded-3xl bg-gradient-to-br from-[#bcebd7] to-[#a6e3c9] p-5 text-[#141414]">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/85 px-3 py-1 text-xs font-semibold">
                  Sold Out Deals
                </span>
                <div className="inline-flex rounded-full bg-white/85 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setSoldPeriod("monthly")}
                    className={`rounded-full px-2.5 py-0.5 ${
                      soldPeriod === "monthly" ? "bg-[#141414] text-white" : ""
                    }`}
                  >
                    Month
                  </button>
                  <button
                    type="button"
                    onClick={() => setSoldPeriod("yearly")}
                    className={`rounded-full px-2.5 py-0.5 ${
                      soldPeriod === "yearly" ? "bg-[#141414] text-white" : ""
                    }`}
                  >
                    Year
                  </button>
                </div>
              </div>
              <div>
                <div className="text-3xl font-bold tracking-tight">
                  {soldOutCount}
                </div>
                <p className="mt-0.5 text-xs text-[#141414]/75">
                  Closed {soldPeriod === "monthly" ? "this month" : "this year"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Today's Scheduled Follow-ups */}
        <section className="rounded-3xl bg-[var(--bg-surface-muted)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">
                Today&apos;s Scheduled Follow-ups ({filteredFollowUps.length})
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Quick Call &amp; WhatsApp actions
              </p>
            </div>
            <Link
              href="/enquiries"
              className="rounded-full bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold"
            >
              View All
            </Link>
          </div>

          {filteredFollowUps.length === 0 ? (
            <div className="rounded-2xl bg-[var(--bg-surface)] py-8 text-center text-xs text-[var(--text-secondary)]">
              All caught up for today!
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredFollowUps.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-surface)] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          item.type === "Buyer"
                            ? "bg-[#dcd5f9] text-[#2e2459]"
                            : item.type === "Seller"
                            ? "bg-[#f9d9b8] text-[#5e3814]"
                            : "bg-[#bcebd7] text-[#124734]"
                        }`}
                      >
                        {item.type}
                      </span>
                      <Link
                        href={item.href}
                        className="truncate text-sm font-semibold hover:underline"
                      >
                        {item.name}
                      </Link>
                      <span className="text-xs text-[var(--text-secondary)]">
                        • {formatDateTime(item.time)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                      {item.context}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${item.phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs font-semibold"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Call
                    </a>
                    <a
                      href={getWhatsAppUrl(
                        item.phone,
                        `Hello ${item.name}, following up from Prime Dealz Kerala regarding your property requirement.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-[#141414] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recently Added Properties */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-secondary)]">
              Recently Added Properties
            </h2>
            <Link
              href="/properties"
              className="text-xs font-semibold hover:underline"
            >
              All Properties
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {recentProperties.map((prop) => (
              <div
                key={prop.id}
                className="pastel-card flex flex-col justify-between rounded-3xl bg-[var(--bg-surface-muted)] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-[11px] font-semibold">
                      {prop.propertyCode}
                    </span>
                    <PropertyStatusBadge status={prop.status} />
                  </div>
                  <h3 className="mt-2.5 line-clamp-1 text-sm font-semibold">
                    {prop.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {prop.location}, {prop.district}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                  <span className="text-[var(--text-secondary)]">
                    {formatLandArea(prop.areaCents, prop.areaAcres)}
                  </span>
                  <span className="font-bold">
                    {formatINR(prop.totalPriceInr)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* RIGHT PROFILE & ACTIVITY PANEL (Warm Beige Container like reference) */}
      <aside className="space-y-5 rounded-3xl bg-[var(--bg-rail)] p-5 xl:col-span-4">
        {/* Shared Partner Admin Header */}
        <div className="flex flex-col items-center pt-2 text-center">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-white p-2 ring-4 ring-white">
            <img
              src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.png`}
              alt="Prime Dealz"
              className="h-full w-full object-contain"
            />
          </div>
          <h2 className="mt-3 text-base font-semibold">Prime Dealz</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            4 Partners • Shared Admin Login
          </p>
        </div>

        {/* Summary Pill */}
        <div className="flex items-center justify-between rounded-full bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold">
          <span>{todaysFollowUps.length} Follow-ups Today</span>
          <span className="rounded-full bg-[#bcebd7] px-2.5 py-0.5 text-[#124734]">
            Active
          </span>
        </div>

        {/* Pastel Stacked Bar Chart Card */}
        <div className="rounded-3xl bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--text-secondary)]">Activity</p>
              <p className="mt-0.5 text-lg font-bold">
                {properties.length} Deals{" "}
                <span className="ml-1 rounded-full bg-[#f4eee7] px-2 py-0.5 text-[11px] font-medium">
                  Great pace!
                </span>
              </p>
            </div>
            <span className="rounded-full bg-[var(--bg-surface-muted)] px-3 py-1 text-[11px] font-semibold">
              6 Mo
            </span>
          </div>

          <div className="mt-5 grid grid-cols-6 items-end gap-2 pt-2">
            {ACTIVITY_BARS.map((bar) => (
              <div key={bar.label} className="flex flex-col items-center gap-1.5">
                <div
                  className={`flex w-full flex-col overflow-hidden rounded-xl ${
                    bar.highlight ? "ring-2 ring-[#141414] ring-offset-2" : ""
                  }`}
                >
                  <div
                    style={{ height: `${bar.h4}px` }}
                    className="w-full bg-[#f9d9b8]"
                  />
                  <div
                    style={{ height: `${bar.h3}px` }}
                    className="w-full bg-[#f6c8cc]"
                  />
                  <div
                    style={{ height: `${bar.h2}px` }}
                    className="w-full bg-[#dcd5f9]"
                  />
                  <div
                    style={{ height: `${bar.h1}px` }}
                    className="w-full bg-[#bcebd7]"
                  />
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    bar.highlight
                      ? "bg-[#141414] text-white"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Hot Leads Pastel Cards (Like "My courses" in reference) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Hot Leads</h3>
            <Link
              href="/leads"
              className="text-xs font-semibold text-[var(--text-secondary)] hover:underline"
            >
              See all
            </Link>
          </div>
          {hotLeads.slice(0, 3).map((lead, idx) => {
            const bg =
              idx === 0
                ? "bg-[#f6c8cc]"
                : idx === 1
                ? "bg-[#f9d9b8]"
                : "bg-[#bcebd7]";
            return (
              <div
                key={`${lead.kind}-${lead.id}`}
                className={`pastel-card rounded-3xl ${bg} p-4 text-[#141414]`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold">
                    {lead.kind} • {lead.district}
                  </span>
                  <LeadQualityBadge quality="Hot" />
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{lead.name}</p>
                    <p className="truncate text-xs text-[#141414]/75">
                      {lead.summary}
                    </p>
                  </div>
                  <a
                    href={getWhatsAppUrl(lead.phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`WhatsApp ${lead.name}`}
                    className="shrink-0 rounded-full bg-white/90 p-2 text-[#141414]"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
