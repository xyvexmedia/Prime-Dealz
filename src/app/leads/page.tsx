"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Columns3,
  Download,
  Edit3,
  MessageCircle,
  Phone,
  Plus,
  Sparkles,
  Table2,
  Trash2,
  Upload,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import {
  BUYER_STATUSES,
  DOCUMENT_STATUSES,
  KERALA_DISTRICTS,
  LEAD_QUALITIES,
  PRICING_UNITS,
  PROPERTY_TYPES,
  SELLER_STATUSES,
  TEAM_MEMBERS,
} from "@/lib/constants";
import {
  acresToCents,
  centsToAcres,
  exportToCSV,
  formatINR,
  formatLandArea,
  getWhatsAppUrl,
  matchPropertiesForBuyer,
  parseCSV,
} from "@/lib/utils";
import {
  DocumentStatusBadge,
  LeadQualityBadge,
  StatusPill,
} from "@/components/ui/Badges";
import { Modal } from "@/components/ui/Modal";
import type {
  BuyerLead,
  BuyerLeadStatus,
  DocumentStatus,
  KeralaDistrict,
  LeadQuality,
  PricingUnit,
  PropertyType,
  SellerLead,
  SellerLeadStatus,
} from "@/types/crm";

export default function LeadsPage() {
  const {
    buyers,
    sellers,
    properties,
    filters,
    role,
    addBuyer,
    updateBuyer,
    deleteBuyer,
    bulkImportBuyers,
    addSeller,
    updateSeller,
    deleteSeller,
    bulkImportSellers,
  } = useCRM();

  const [activeTab, setActiveTab] = useState<"buyers" | "sellers">("buyers");
  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");

  // Modals
  const [selectedBuyer, setSelectedBuyer] = useState<BuyerLead | null>(null);
  const [buyerFormOpen, setBuyerFormOpen] = useState(false);
  const [editingBuyer, setEditingBuyer] = useState<BuyerLead | null>(null);

  const [sellerFormOpen, setSellerFormOpen] = useState(false);
  const [editingSeller, setEditingSeller] = useState<SellerLead | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filtered Buyers
  const filteredBuyers = useMemo(() => {
    const q = filters.search.toLowerCase();
    const minC = filters.minCents ? Number(filters.minCents) : null;
    const maxC = filters.maxCents ? Number(filters.maxCents) : null;

    return buyers.filter((b) => {
      if (filters.district !== "All" && b.district !== filters.district)
        return false;
      if (
        filters.leadQuality !== "All" &&
        b.leadQuality !== filters.leadQuality
      )
        return false;
      if (minC !== null && b.areaCents < minC) return false;
      if (maxC !== null && b.areaCents > maxC) return false;
      if (q) {
        const hay = `${b.fullName} ${b.phone} ${b.district} ${b.preferredLocations.join(" ")} ${b.propertyType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [buyers, filters]);

  // Filtered Sellers
  const filteredSellers = useMemo(() => {
    const q = filters.search.toLowerCase();
    const minC = filters.minCents ? Number(filters.minCents) : null;
    const maxC = filters.maxCents ? Number(filters.maxCents) : null;

    return sellers.filter((s) => {
      if (filters.district !== "All" && s.district !== filters.district)
        return false;
      if (
        filters.leadQuality !== "All" &&
        s.leadQuality !== filters.leadQuality
      )
        return false;
      if (minC !== null && s.areaCents < minC) return false;
      if (maxC !== null && s.areaCents > maxC) return false;
      if (q) {
        const hay = `${s.ownerName} ${s.phone} ${s.district} ${s.propertyLocation} ${s.propertyType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sellers, filters]);

  const handleExportCSV = () => {
    if (activeTab === "buyers") {
      exportToCSV(
        "prime-dealz-buyers.csv",
        filteredBuyers.map((b) => ({
          FullName: b.fullName,
          Phone: b.phone,
          WhatsApp: b.whatsapp,
          District: b.district,
          PreferredLocations: b.preferredLocations.join("; "),
          PropertyType: b.propertyType,
          AreaCents: b.areaCents,
          AreaAcres: b.areaAcres,
          AreaSqFt: b.areaSqft ?? "",
          BudgetMinINR: b.budgetMin,
          BudgetMaxINR: b.budgetMax,
          Quality: b.leadQuality,
          Status: b.status,
          Notes: b.notes,
        }))
      );
    } else {
      exportToCSV(
        "prime-dealz-sellers.csv",
        filteredSellers.map((s) => ({
          OwnerName: s.ownerName,
          Phone: s.phone,
          WhatsApp: s.whatsapp,
          Location: s.propertyLocation,
          District: s.district,
          PropertyType: s.propertyType,
          AreaCents: s.areaCents,
          AreaAcres: s.areaAcres,
          ExpectedPriceINR: s.expectedPrice,
          PricingUnit: s.pricingUnit,
          DocumentStatus: s.documentStatus,
          Quality: s.leadQuality,
          Status: s.status,
          Notes: s.notes,
        }))
      );
    }
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const rows = parseCSV(text);
    if (rows.length === 0) return;

    if (activeTab === "buyers") {
      bulkImportBuyers(
        rows.map((r) => {
          const cents = Number(r.AreaCents || 15);
          return {
            fullName: r.FullName || r.Name || "Imported Buyer",
            phone: r.Phone || "+91 00000 00000",
            whatsapp: r.WhatsApp || r.Phone || "+91 00000 00000",
            preferredLocations: (r.PreferredLocations || "")
              .split(";")
              .map((x) => x.trim())
              .filter(Boolean),
            district: KERALA_DISTRICTS.includes(r.District as KeralaDistrict)
              ? (r.District as KeralaDistrict)
              : "Ernakulam",
            propertyType: PROPERTY_TYPES.includes(
              r.PropertyType as PropertyType
            )
              ? (r.PropertyType as PropertyType)
              : "Residential Land",
            areaCents: cents,
            areaAcres: centsToAcres(cents),
            preferredUnit: "Cents",
            budgetMin: Number(r.BudgetMinINR || 5000000),
            budgetMax: Number(r.BudgetMaxINR || 15000000),
            leadQuality: LEAD_QUALITIES.includes(r.Quality as LeadQuality)
              ? (r.Quality as LeadQuality)
              : "Warm",
            status: "New",
            assignedStaffId: TEAM_MEMBERS[0].id,
            notes: r.Notes || "Imported via CSV",
          };
        })
      );
    } else {
      bulkImportSellers(
        rows.map((r) => {
          const cents = Number(r.AreaCents || 20);
          return {
            ownerName: r.OwnerName || r.Name || "Imported Seller",
            phone: r.Phone || "+91 00000 00000",
            whatsapp: r.WhatsApp || r.Phone || "+91 00000 00000",
            propertyLocation: r.Location || "Kerala",
            district: KERALA_DISTRICTS.includes(r.District as KeralaDistrict)
              ? (r.District as KeralaDistrict)
              : "Ernakulam",
            areaCents: cents,
            areaAcres: centsToAcres(cents),
            propertyType: PROPERTY_TYPES.includes(
              r.PropertyType as PropertyType
            )
              ? (r.PropertyType as PropertyType)
              : "Residential Land",
            expectedPrice: Number(r.ExpectedPriceINR || 800000),
            pricingUnit: "Per Cent",
            documentStatus: "Pending Verification",
            leadQuality: LEAD_QUALITIES.includes(r.Quality as LeadQuality)
              ? (r.Quality as LeadQuality)
              : "Warm",
            status: "New",
            assignedStaffId: TEAM_MEMBERS[0].id,
            notes: r.Notes || "Imported via CSV",
          };
        })
      );
    }
    e.target.value = "";
  };

  const buyerMatches = useMemo(() => {
    if (!selectedBuyer) return [];
    return matchPropertiesForBuyer(selectedBuyer, properties);
  }, [selectedBuyer, properties]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leads Management</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Track Buyer requirements & Seller listings across all 14 Kerala districts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleImportCSV}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeTab === "buyers") {
                setEditingBuyer(null);
                setBuyerFormOpen(true);
              } else {
                setEditingSeller(null);
                setSellerFormOpen(true);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#141414] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            {activeTab === "buyers" ? "Add Buyer Lead" : "Add Seller Lead"}
          </button>
        </div>
      </div>

      {/* Tabs + View Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Lead type tabs"
          className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "buyers"}
            onClick={() => setActiveTab("buyers")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "buyers"
                ? "bg-[#141414] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Buyers List ({filteredBuyers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "sellers"}
            onClick={() => setActiveTab("sellers")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "sellers"
                ? "bg-[#141414] text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Sellers List ({filteredSellers.length})
          </button>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === "table"
                ? "bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === "kanban"
                ? "bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Kanban Pipeline
          </button>
        </div>
      </div>

      {/* BUYERS TAB */}
      {activeTab === "buyers" && viewMode === "table" && (
        <div
          tabIndex={0}
          role="region"
          aria-label="Buyers list table"
          className="table-wrapper rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <table className="crm-table crm-table-responsive text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <th className="px-4 py-3">Buyer Name</th>
                <th className="px-4 py-3">District & Locations</th>
                <th className="px-4 py-3">Requirement</th>
                <th className="px-4 py-3">Budget (INR)</th>
                <th className="px-4 py-3">Quality</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredBuyers.map((b) => {
                const matchCount = matchPropertiesForBuyer(b, properties).length;
                return (
                  <tr
                    key={b.id}
                    className="transition-colors hover:bg-[var(--bg-surface-hover)]"
                  >
                    <th className="px-4 py-3 font-medium">
                      <button
                        type="button"
                        onClick={() => setSelectedBuyer(b)}
                        className="text-left font-semibold text-[#141414] hover:underline dark:text-emerald-400"
                      >
                        {b.fullName}
                      </button>
                      <div className="text-xs font-normal text-[var(--text-secondary)]">
                        {b.phone}
                      </div>
                    </th>
                    <td data-label="District" className="px-4 py-3">
                      <div className="font-medium">{b.district}</div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {b.preferredLocations.join(", ") || "Any"}
                      </div>
                    </td>
                    <td data-label="Requirement" className="px-4 py-3">
                      <div className="font-medium">{b.propertyType}</div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {b.preferredUnit === "Sq.Ft" && b.areaSqft
                          ? `${b.areaSqft} Sq.Ft`
                          : formatLandArea(b.areaCents, b.areaAcres)}
                      </div>
                    </td>
                    <td data-label="Budget" className="px-4 py-3 font-medium">
                      {formatINR(b.budgetMin)} – {formatINR(b.budgetMax)}
                    </td>
                    <td data-label="Quality" className="px-4 py-3">
                      <LeadQualityBadge quality={b.leadQuality} />
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <select
                        aria-label={`Status for ${b.fullName}`}
                        value={b.status}
                        onChange={(e) =>
                          updateBuyer(b.id, {
                            status: e.target.value as BuyerLeadStatus,
                          })
                        }
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-1 text-xs font-medium outline-none"
                      >
                        {BUYER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td data-label="Actions" className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedBuyer(b)}
                          title="Smart Matched Properties"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-[#141414] hover:bg-emerald-500/20 dark:text-emerald-300"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {matchCount}
                        </button>
                        <a
                          href={getWhatsAppUrl(b.whatsapp || b.phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${b.fullName}`}
                          className="rounded-lg p-1.5 text-[#141414] hover:bg-emerald-500/10"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBuyer(b);
                            setBuyerFormOpen(true);
                          }}
                          aria-label={`Edit ${b.fullName}`}
                          className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        {role === "admin" && (
                          <button
                            type="button"
                            onClick={() => deleteBuyer(b.id)}
                            aria-label={`Delete ${b.fullName}`}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* BUYERS KANBAN */}
      {activeTab === "buyers" && viewMode === "kanban" && (
        <div className="grid grid-cols-1 gap-4 overflow-x-auto pb-2 md:grid-cols-3 xl:grid-cols-6">
          {BUYER_STATUSES.map((status) => {
            const col = filteredBuyers.filter((b) => b.status === status);
            return (
              <div
                key={status}
                className="flex min-w-[230px] flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    {status}
                  </span>
                  <span className="rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-semibold">
                    {col.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {col.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBuyer(b)}
                          className="text-left text-sm font-semibold hover:underline"
                        >
                          {b.fullName}
                        </button>
                        <LeadQualityBadge quality={b.leadQuality} />
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {b.district} • {b.propertyType}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#141414] dark:text-emerald-400">
                        {formatINR(b.budgetMax)}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
                        <select
                          aria-label={`Move ${b.fullName} status`}
                          value={b.status}
                          onChange={(e) =>
                            updateBuyer(b.id, {
                              status: e.target.value as BuyerLeadStatus,
                            })
                          }
                          className="rounded-md bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[11px] font-medium outline-none"
                        >
                          {BUYER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <a
                          href={`tel:${b.phone}`}
                          className="text-[var(--text-secondary)] hover:text-[#141414]"
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SELLERS TAB */}
      {activeTab === "sellers" && viewMode === "table" && (
        <div
          tabIndex={0}
          role="region"
          aria-label="Sellers list table"
          className="table-wrapper rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <table className="crm-table crm-table-responsive text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <th className="px-4 py-3">Owner / Seller</th>
                <th className="px-4 py-3">Property Location</th>
                <th className="px-4 py-3">Land & Type</th>
                <th className="px-4 py-3">Expected Price</th>
                <th className="px-4 py-3">Documents</th>
                <th className="px-4 py-3">Quality & Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredSellers.map((s) => (
                <tr
                  key={s.id}
                  className="transition-colors hover:bg-[var(--bg-surface-hover)]"
                >
                  <th className="px-4 py-3 font-medium">
                    <div className="font-semibold">{s.ownerName}</div>
                    <div className="text-xs font-normal text-[var(--text-secondary)]">
                      {s.phone}
                    </div>
                  </th>
                  <td data-label="Location" className="px-4 py-3">
                    <div className="font-medium">{s.propertyLocation}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {s.district}
                    </div>
                  </td>
                  <td data-label="Land Details" className="px-4 py-3">
                    <div className="font-medium">{s.propertyType}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {formatLandArea(s.areaCents, s.areaAcres)}
                    </div>
                  </td>
                  <td data-label="Expected Price" className="px-4 py-3">
                    <div className="font-semibold text-[#141414] dark:text-emerald-400">
                      {formatINR(s.expectedPrice)}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {s.pricingUnit}
                    </div>
                  </td>
                  <td data-label="Documents" className="px-4 py-3">
                    <DocumentStatusBadge status={s.documentStatus} />
                  </td>
                  <td data-label="Status" className="px-4 py-3">
                    <div className="flex flex-col items-start gap-1">
                      <LeadQualityBadge quality={s.leadQuality} />
                      <select
                        aria-label={`Status for ${s.ownerName}`}
                        value={s.status}
                        onChange={(e) =>
                          updateSeller(s.id, {
                            status: e.target.value as SellerLeadStatus,
                          })
                        }
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-0.5 text-xs font-medium outline-none"
                      >
                        {SELLER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td data-label="Actions" className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <a
                        href={getWhatsAppUrl(s.whatsapp || s.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`WhatsApp ${s.ownerName}`}
                        className="rounded-lg p-1.5 text-[#141414] hover:bg-emerald-500/10"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSeller(s);
                          setSellerFormOpen(true);
                        }}
                        aria-label={`Edit ${s.ownerName}`}
                        className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {role === "admin" && (
                        <button
                          type="button"
                          onClick={() => deleteSeller(s.id)}
                          aria-label={`Delete ${s.ownerName}`}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SELLERS KANBAN */}
      {activeTab === "sellers" && viewMode === "kanban" && (
        <div className="grid grid-cols-1 gap-4 overflow-x-auto pb-2 md:grid-cols-3 xl:grid-cols-7">
          {SELLER_STATUSES.map((status) => {
            const col = filteredSellers.filter((s) => s.status === status);
            return (
              <div
                key={status}
                className="flex min-w-[220px] flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    {status}
                  </span>
                  <span className="rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-semibold">
                    {col.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {col.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold">
                          {s.ownerName}
                        </span>
                        <LeadQualityBadge quality={s.leadQuality} />
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {s.propertyLocation}, {s.district}
                      </p>
                      <p className="mt-1 text-xs font-medium">
                        {formatLandArea(s.areaCents, s.areaAcres)}
                      </p>
                      <div className="mt-2">
                        <DocumentStatusBadge status={s.documentStatus} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SMART MATCHING BUYER PROFILE MODAL */}
      <Modal
        open={Boolean(selectedBuyer)}
        onClose={() => setSelectedBuyer(null)}
        title={selectedBuyer ? `${selectedBuyer.fullName} — Buyer Profile` : ""}
        subtitle={
          selectedBuyer
            ? `${selectedBuyer.district} • ${selectedBuyer.propertyType} • Budget ${formatINR(selectedBuyer.budgetMin)} – ${formatINR(selectedBuyer.budgetMax)}`
            : ""
        }
        maxWidthClass="max-w-3xl"
      >
        {selectedBuyer && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-4 text-xs sm:grid-cols-4">
              <div>
                <span className="text-[var(--text-secondary)]">Phone</span>
                <p className="mt-0.5 font-semibold">{selectedBuyer.phone}</p>
              </div>
              <div>
                <span className="text-[var(--text-secondary)]">Area Needed</span>
                <p className="mt-0.5 font-semibold">
                  {formatLandArea(
                    selectedBuyer.areaCents,
                    selectedBuyer.areaAcres
                  )}
                </p>
              </div>
              <div>
                <span className="text-[var(--text-secondary)]">Quality</span>
                <div className="mt-0.5">
                  <LeadQualityBadge quality={selectedBuyer.leadQuality} />
                </div>
              </div>
              <div>
                <span className="text-[var(--text-secondary)]">Status</span>
                <div className="mt-0.5">
                  <StatusPill status={selectedBuyer.status} />
                </div>
              </div>
            </div>

            {selectedBuyer.notes && (
              <div className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">Notes: </strong>
                {selectedBuyer.notes}
              </div>
            )}

            {/* Smart Property-Buyer Auto-Matching */}
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#141414]" />
                <h2 className="text-sm font-bold">
                  Smart Matched Properties ({buyerMatches.length})
                </h2>
              </div>
              {buyerMatches.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
                  No active &ldquo;Currently Selling&rdquo; properties in{" "}
                  {selectedBuyer.district} matched this buyer&apos;s criteria yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {buyerMatches.map(({ property, score, reasons }) => (
                    <div
                      key={property.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-[var(--accent-soft)]/50 p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#141414] dark:text-emerald-300">
                            {property.propertyCode}
                          </span>
                          <span className="rounded-full bg-[#141414] px-2 py-0.5 text-[10px] font-bold text-white">
                            {score}% Match
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold">
                          {property.title}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {property.location}, {property.district} •{" "}
                          {formatLandArea(
                            property.areaCents,
                            property.areaAcres
                          )}{" "}
                          • {formatINR(property.totalPriceInr)}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {reasons.map((r) => (
                            <span
                              key={r}
                              className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                      <a
                        href={getWhatsAppUrl(
                          selectedBuyer.whatsapp || selectedBuyer.phone,
                          `Hi ${selectedBuyer.fullName}, we found a matching property (${property.propertyCode}: ${property.title}) in ${property.location} for ${formatINR(property.totalPriceInr)}. Would you like to schedule a site visit?`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#141414] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Send Match
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* ADD / EDIT BUYER MODAL */}
      <BuyerFormModal
        open={buyerFormOpen}
        onClose={() => setBuyerFormOpen(false)}
        initial={editingBuyer}
        onSave={(data) => {
          if (editingBuyer) updateBuyer(editingBuyer.id, data);
          else addBuyer(data);
          setBuyerFormOpen(false);
        }}
      />

      {/* ADD / EDIT SELLER MODAL */}
      <SellerFormModal
        open={sellerFormOpen}
        onClose={() => setSellerFormOpen(false)}
        initial={editingSeller}
        onSave={(data) => {
          if (editingSeller) updateSeller(editingSeller.id, data);
          else addSeller(data);
          setSellerFormOpen(false);
        }}
      />
    </div>
  );
}

function BuyerFormModal({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial: BuyerLead | null;
  onSave: (data: Omit<BuyerLead, "id" | "createdAt">) => void;
}) {
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(initial?.whatsapp ?? "");
  const [district, setDistrict] = useState<KeralaDistrict>(
    initial?.district ?? "Ernakulam"
  );
  const [locations, setLocations] = useState(
    initial?.preferredLocations.join(", ") ?? ""
  );
  const [propertyType, setPropertyType] = useState<PropertyType>(
    initial?.propertyType ?? "Residential Land"
  );
  const [preferredUnit, setPreferredUnit] = useState<
    "Cents" | "Acres" | "Sq.Ft"
  >(initial?.preferredUnit ?? "Cents");
  const [areaCents, setAreaCents] = useState(String(initial?.areaCents ?? 15));
  const [areaAcres, setAreaAcres] = useState(
    String(initial?.areaAcres ?? 0.15)
  );
  const [areaSqft, setAreaSqft] = useState(String(initial?.areaSqft ?? ""));
  const [budgetMin, setBudgetMin] = useState(
    String(initial?.budgetMin ?? 5000000)
  );
  const [budgetMax, setBudgetMax] = useState(
    String(initial?.budgetMax ?? 15000000)
  );
  const [leadQuality, setLeadQuality] = useState<LeadQuality>(
    initial?.leadQuality ?? "Warm"
  );
  const [status, setStatus] = useState<BuyerLeadStatus>(
    initial?.status ?? "New"
  );
  const [assignedStaffId, setAssignedStaffId] = useState(
    initial?.assignedStaffId ?? TEAM_MEMBERS[0].id
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");

  React.useEffect(() => {
    setFullName(initial?.fullName ?? "");
    setPhone(initial?.phone ?? "");
    setWhatsapp(initial?.whatsapp ?? "");
    setDistrict(initial?.district ?? "Ernakulam");
    setLocations(initial?.preferredLocations.join(", ") ?? "");
    setPropertyType(initial?.propertyType ?? "Residential Land");
    setPreferredUnit(initial?.preferredUnit ?? "Cents");
    setAreaCents(String(initial?.areaCents ?? 15));
    setAreaAcres(String(initial?.areaAcres ?? 0.15));
    setAreaSqft(String(initial?.areaSqft ?? ""));
    setBudgetMin(String(initial?.budgetMin ?? 5000000));
    setBudgetMax(String(initial?.budgetMax ?? 15000000));
    setLeadQuality(initial?.leadQuality ?? "Warm");
    setStatus(initial?.status ?? "New");
    setAssignedStaffId(initial?.assignedStaffId ?? TEAM_MEMBERS[0].id);
    setNotes(initial?.notes ?? "");
  }, [initial, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      fullName,
      phone,
      whatsapp: whatsapp || phone,
      preferredLocations: locations
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      district,
      propertyType,
      preferredUnit,
      areaCents: Number(areaCents) || 0,
      areaAcres: Number(areaAcres) || 0,
      areaSqft: areaSqft ? Number(areaSqft) : undefined,
      budgetMin: Number(budgetMin) || 0,
      budgetMax: Number(budgetMax) || 0,
      leadQuality,
      status,
      assignedStaffId,
      notes,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit Buyer Lead" : "New Buyer Lead"}
      subtitle="Capture buyer requirement, Kerala district, land area, and budget"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Full Name *
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none focus:border-blue-500"
              placeholder="e.g. Dr. Vivek Menon"
            />
            <span className="field-error">Please enter the buyer&apos;s name.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Phone Number *
            </label>
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none focus:border-blue-500"
              placeholder="+91 98470 12345"
            />
            <span className="field-error">Please enter a valid phone number.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              WhatsApp Number
            </label>
            <input
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none focus:border-blue-500"
              placeholder="Same as phone if blank"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Kerala District *
            </label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value as KeralaDistrict)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            >
              {KERALA_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Preferred Locations (comma-separated)
            </label>
            <input
              value={locations}
              onChange={(e) => setLocations(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
              placeholder="Kakkanad, Edappally"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Property Type
            </label>
            <select
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value as PropertyType)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            >
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Land Area with Unit Selector & Auto Conversion */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold">
              Required Land Area (100 Cents = 1 Acre)
            </span>
            <select
              aria-label="Preferred area unit"
              value={preferredUnit}
              onChange={(e) =>
                setPreferredUnit(e.target.value as "Cents" | "Acres" | "Sq.Ft")
              }
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium"
            >
              <option value="Cents">Cents</option>
              <option value="Acres">Acres</option>
              <option value="Sq.Ft">Sq.Ft</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                Cents
              </label>
              <input
                type="number"
                step="0.01"
                value={areaCents}
                onChange={(e) => {
                  setAreaCents(e.target.value);
                  setAreaAcres(String(centsToAcres(Number(e.target.value))));
                }}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                Acres
              </label>
              <input
                type="number"
                step="0.001"
                value={areaAcres}
                onChange={(e) => {
                  setAreaAcres(e.target.value);
                  setAreaCents(String(acresToCents(Number(e.target.value))));
                }}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                Sq.Ft (Optional)
              </label>
              <input
                type="number"
                value={areaSqft}
                onChange={(e) => setAreaSqft(e.target.value)}
                placeholder="e.g. 1650"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Budget Min (₹)
            </label>
            <input
              type="number"
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Budget Max (₹)
            </label>
            <input
              type="number"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Lead Quality
            </label>
            <select
              value={leadQuality}
              onChange={(e) => setLeadQuality(e.target.value as LeadQuality)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              {LEAD_QUALITIES.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Assigned Staff
            </label>
            <select
              value={assignedStaffId}
              onChange={(e) => setAssignedStaffId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              {TEAM_MEMBERS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#141414] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            {initial ? "Save Changes" : "Create Buyer Lead"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function SellerFormModal({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial: SellerLead | null;
  onSave: (data: Omit<SellerLead, "id" | "createdAt">) => void;
}) {
  const [ownerName, setOwnerName] = useState(initial?.ownerName ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(initial?.whatsapp ?? "");
  const [propertyLocation, setPropertyLocation] = useState(
    initial?.propertyLocation ?? ""
  );
  const [district, setDistrict] = useState<KeralaDistrict>(
    initial?.district ?? "Ernakulam"
  );
  const [areaCents, setAreaCents] = useState(String(initial?.areaCents ?? 20));
  const [areaAcres, setAreaAcres] = useState(String(initial?.areaAcres ?? 0.2));
  const [propertyType, setPropertyType] = useState<PropertyType>(
    initial?.propertyType ?? "Residential Land"
  );
  const [expectedPrice, setExpectedPrice] = useState(
    String(initial?.expectedPrice ?? 900000)
  );
  const [pricingUnit, setPricingUnit] = useState<PricingUnit>(
    initial?.pricingUnit ?? "Per Cent"
  );
  const [documentStatus, setDocumentStatus] = useState<DocumentStatus>(
    initial?.documentStatus ?? "Pending Verification"
  );
  const [leadQuality, setLeadQuality] = useState<LeadQuality>(
    initial?.leadQuality ?? "Warm"
  );
  const [status, setStatus] = useState<SellerLeadStatus>(
    initial?.status ?? "New"
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");

  React.useEffect(() => {
    setOwnerName(initial?.ownerName ?? "");
    setPhone(initial?.phone ?? "");
    setWhatsapp(initial?.whatsapp ?? "");
    setPropertyLocation(initial?.propertyLocation ?? "");
    setDistrict(initial?.district ?? "Ernakulam");
    setAreaCents(String(initial?.areaCents ?? 20));
    setAreaAcres(String(initial?.areaAcres ?? 0.2));
    setPropertyType(initial?.propertyType ?? "Residential Land");
    setExpectedPrice(String(initial?.expectedPrice ?? 900000));
    setPricingUnit(initial?.pricingUnit ?? "Per Cent");
    setDocumentStatus(initial?.documentStatus ?? "Pending Verification");
    setLeadQuality(initial?.leadQuality ?? "Warm");
    setStatus(initial?.status ?? "New");
    setNotes(initial?.notes ?? "");
  }, [initial, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ownerName,
      phone,
      whatsapp: whatsapp || phone,
      propertyLocation,
      district,
      areaCents: Number(areaCents) || 0,
      areaAcres: Number(areaAcres) || 0,
      propertyType,
      expectedPrice: Number(expectedPrice) || 0,
      pricingUnit,
      documentStatus,
      leadQuality,
      status,
      assignedStaffId: TEAM_MEMBERS[0].id,
      notes,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit Seller Lead" : "New Seller Lead"}
      subtitle="Record property owner details, Cents/Acres, expected price, and title status"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Owner / Seller Name *
            </label>
            <input
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
            <span className="field-error">Owner name is required.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Phone Number *
            </label>
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
            <span className="field-error">Phone number is required.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Property Location (Town/Panchayat) *
            </label>
            <input
              required
              value={propertyLocation}
              onChange={(e) => setPropertyLocation(e.target.value)}
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
              placeholder="e.g. Kakkanad, Thondayad"
            />
            <span className="field-error">Location is required.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Kerala District
            </label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value as KeralaDistrict)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            >
              {KERALA_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Land Area (Cents)
            </label>
            <input
              type="number"
              step="0.01"
              value={areaCents}
              onChange={(e) => {
                setAreaCents(e.target.value);
                setAreaAcres(String(centsToAcres(Number(e.target.value))));
              }}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Land Area (Acres)
            </label>
            <input
              type="number"
              step="0.001"
              value={areaAcres}
              onChange={(e) => {
                setAreaAcres(e.target.value);
                setAreaCents(String(acresToCents(Number(e.target.value))));
              }}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Property Type
            </label>
            <select
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value as PropertyType)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            >
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Expected Price (₹)
            </label>
            <input
              type="number"
              value={expectedPrice}
              onChange={(e) => setExpectedPrice(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Unit</label>
            <select
              value={pricingUnit}
              onChange={(e) => setPricingUnit(e.target.value as PricingUnit)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              {PRICING_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Document Status
            </label>
            <select
              value={documentStatus}
              onChange={(e) =>
                setDocumentStatus(e.target.value as DocumentStatus)
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              {DOCUMENT_STATUSES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Quality</label>
            <select
              value={leadQuality}
              onChange={(e) => setLeadQuality(e.target.value as LeadQuality)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              {LEAD_QUALITIES.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#141414] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            {initial ? "Save Changes" : "Create Seller Lead"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
