"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  FileCheck2,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Route,
  Share2,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import {
  DOCUMENT_STATUSES,
  KERALA_DISTRICTS,
  PRICING_UNITS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  ROAD_ACCESS_TYPES,
} from "@/lib/constants";
import {
  acresToCents,
  buildPropertyWhatsAppMessage,
  centsToAcres,
  computeTotalPriceInr,
  exportToCSV,
  formatINR,
  formatLandArea,
} from "@/lib/utils";
import {
  DocumentStatusBadge,
  PropertyStatusBadge,
} from "@/components/ui/Badges";
import { Modal } from "@/components/ui/Modal";
import type {
  DocumentStatus,
  KeralaDistrict,
  PlotShape,
  PricingUnit,
  Property,
  PropertyStatus,
  PropertyType,
  RoadAccessType,
} from "@/types/crm";

const PLOT_SHAPES: PlotShape[] = [
  "Rectangular",
  "Square",
  "L-Shape",
  "Corner Plot",
  "Irregular",
];

const COMMON_DOCUMENTS = [
  "Original Aadharam (Title Deed)",
  "Land Tax Receipt (Karam)",
  "Encumbrance Certificate (EC)",
  "Possession Certificate",
  "Location Sketch",
  "Thandaper Account",
  "Building Permit / Occupancy",
  "Data Bank Exclusion (Purayidam)",
];

function PlotShapeDiagram({
  shape = "Rectangular",
  dimensions,
  roadAccess,
}: {
  shape?: PlotShape;
  dimensions?: string;
  roadAccess: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] p-4">
      <svg
        viewBox="0 0 220 140"
        className="h-32 w-full max-w-[220px]"
        aria-label={`Aadharam plot shape: ${shape}`}
      >
        {/* Road Strip at bottom */}
        <rect
          x="15"
          y="112"
          width="190"
          height="16"
          rx="4"
          fill="#334155"
        />
        <text
          x="110"
          y="123"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="8"
          fontWeight="600"
        >
          {roadAccess.toUpperCase()}
        </text>

        {/* Plot Shape */}
        {shape === "Square" && (
          <rect
            x="60"
            y="18"
            width="100"
            height="88"
            rx="4"
            fill="#bcebd7"
            stroke="#141414"
            strokeWidth="2.5"
          />
        )}
        {shape === "Rectangular" && (
          <rect
            x="38"
            y="22"
            width="144"
            height="84"
            rx="4"
            fill="#dcd5f9"
            stroke="#141414"
            strokeWidth="2.5"
          />
        )}
        {shape === "L-Shape" && (
          <path
            d="M45 20 H115 V62 H175 V106 H45 Z"
            fill="#f9d9b8"
            stroke="#141414"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
        {shape === "Corner Plot" && (
          <>
            <rect
              x="16"
              y="18"
              width="14"
              height="90"
              rx="3"
              fill="#475569"
            />
            <rect
              x="36"
              y="20"
              width="148"
              height="86"
              rx="4"
              fill="#f6c8cc"
              stroke="#141414"
              strokeWidth="2.5"
            />
          </>
        )}
        {shape === "Irregular" && (
          <polygon
            points="45,28 158,18 182,78 145,106 38,104"
            fill="#bcebd7"
            stroke="#141414"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}

        <text
          x="110"
          y="67"
          textAnchor="middle"
          fill="#141414"
          fontSize="11"
          fontWeight="700"
        >
          {shape}
        </text>
      </svg>
      <p className="mt-2 text-center text-xs font-medium text-[var(--text-secondary)]">
        {dimensions || "Standard boundary sketch as per Aadharam"}
      </p>
    </div>
  );
}

export default function PropertiesPage() {
  const {
    properties,
    sellers,
    agents,
    filters,
    setFilters,
    role,
    addProperty,
    updateProperty,
    deleteProperty,
  } = useCRM();

  const [statusTab, setStatusTab] = useState<PropertyStatus | "All">("All");
  const [detailPropertyId, setDetailPropertyId] = useState<string | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const modalFileInputRef = useRef<HTMLInputElement>(null);

  const detailProperty = useMemo(
    () => properties.find((p) => p.id === detailPropertyId) ?? null,
    [properties, detailPropertyId]
  );

  const districtFilteredProperties = useMemo(() => {
    if (filters.district === "All") return properties;
    return properties.filter((p) => p.district === filters.district);
  }, [properties, filters.district]);

  const districtCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of properties) {
      counts.set(p.district, (counts.get(p.district) ?? 0) + 1);
    }
    return counts;
  }, [properties]);

  const filteredProperties = useMemo(() => {
    const q = filters.search.toLowerCase();
    const minC = filters.minCents ? Number(filters.minCents) : null;
    const maxC = filters.maxCents ? Number(filters.maxCents) : null;

    return districtFilteredProperties.filter((p) => {
      const effectiveStatus =
        statusTab !== "All" ? statusTab : filters.propertyStatus;
      if (effectiveStatus !== "All" && p.status !== effectiveStatus)
        return false;
      if (minC !== null && p.areaCents < minC) return false;
      if (maxC !== null && p.areaCents > maxC) return false;
      if (q) {
        const hay = `${p.propertyCode} ${p.title} ${p.location} ${p.district} ${p.propertyType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [districtFilteredProperties, statusTab, filters]);

  const handleExportCSV = () => {
    exportToCSV(
      "prime-dealz-properties.csv",
      filteredProperties.map((p) => ({
        PropertyID: p.propertyCode,
        Title: p.title,
        Location: p.location,
        District: p.district,
        Type: p.propertyType,
        Status: p.status,
        Cents: p.areaCents,
        Acres: p.areaAcres,
        RoadAccess: p.roadAccess,
        PlotShape: p.plotShape ?? "",
        SurveyNumber: p.surveyNumber ?? "",
        DocumentStatus: p.documentStatus ?? "",
        Price: p.price,
        PricingUnit: p.pricingUnit,
        TotalPriceINR: p.totalPriceInr,
        GoogleMaps: p.googleMapsUrl ?? "",
      }))
    );
  };

  const handleUploadPhotosToDetail = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!detailProperty || !e.target.files?.length) return;
    const files = Array.from(e.target.files);
    const dataUrls = await Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.readAsDataURL(file);
          })
      )
    );
    updateProperty(detailProperty.id, {
      images: [...detailProperty.images, ...dataUrls],
    });
    setActivePhotoIdx(detailProperty.images.length);
    e.target.value = "";
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Property Inventory
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Click any property card to inspect Aadharam shape, documents,
            facilities, and photo gallery
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProperty(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Property
          </button>
        </div>
      </div>

      {/* Category / Status Tabs + District Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Property status categories"
          className="flex flex-wrap gap-2"
        >
          {(["All", ...PROPERTY_STATUSES] as const).map((tab) => {
            const count =
              tab === "All"
                ? districtFilteredProperties.length
                : districtFilteredProperties.filter((p) => p.status === tab)
                    .length;
            const active = statusTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusTab(tab)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#141414] text-white"
                    : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex items-center">
            <MapPin
              className={`pointer-events-none absolute left-3.5 h-3.5 w-3.5 ${
                filters.district !== "All"
                  ? "text-white"
                  : "text-[var(--text-secondary)]"
              }`}
            />
            <select
              aria-label="Filter inventory by Kerala District"
              value={filters.district}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  district: e.target.value as KeralaDistrict | "All",
                }))
              }
              className={`rounded-full py-2 pl-9 pr-4 text-xs font-semibold outline-none transition-colors ${
                filters.district !== "All"
                  ? "bg-[#141414] text-white"
                  : "bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
              }`}
            >
              <option value="All">
                All Districts ({properties.length})
              </option>
              {KERALA_DISTRICTS.map((d) => {
                const count = districtCounts.get(d) ?? 0;
                return (
                  <option key={d} value={d}>
                    {d} ({count})
                  </option>
                );
              })}
            </select>
          </div>
          {filters.district !== "All" && (
            <button
              type="button"
              onClick={() =>
                setFilters((f) => ({ ...f, district: "All" }))
              }
              className="rounded-full bg-[var(--bg-surface-muted)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Property Cards Grid */}
      {filteredProperties.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center text-sm text-[var(--text-secondary)]">
          No properties match the current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredProperties.map((prop) => {
            const linkedAgent = agents.find((a) => a.id === prop.linkedAgentId);
            const linkedSeller = sellers.find(
              (s) => s.id === prop.linkedSellerId
            );
            const waShareUrl = `https://wa.me/?text=${encodeURIComponent(
              buildPropertyWhatsAppMessage(prop)
            )}`;

            return (
              <article
                key={prop.id}
                onClick={() => {
                  setActivePhotoIdx(0);
                  setDetailPropertyId(prop.id);
                }}
                className="pastel-card flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              >
                {/* Cover Image */}
                <div className="relative h-44 w-full bg-[var(--bg-surface-muted)]">
                  {prop.images[0] ? (
                    <img
                      src={prop.images[0]}
                      alt={prop.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[var(--text-muted)]">
                      <ImageIcon className="h-10 w-10 opacity-40" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex items-center gap-2">
                    <span className="rounded-full bg-[#141414] px-2.5 py-1 font-mono text-[11px] font-bold text-white">
                      {prop.propertyCode}
                    </span>
                    {prop.images.length > 0 && (
                      <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#141414]">
                        {prop.images.length} Photos
                      </span>
                    )}
                  </div>
                  <div className="absolute right-3 top-3">
                    <PropertyStatusBadge status={prop.status} />
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="text-left text-base font-semibold leading-snug">
                    {prop.title}
                  </h2>

                  <p className="mt-1 flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {prop.location}, {prop.district}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-[var(--bg-surface-muted)] p-3 text-xs">
                    <div>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Land Area
                      </span>
                      <p className="font-semibold">
                        {formatLandArea(prop.areaCents, prop.areaAcres)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Price ({prop.pricingUnit})
                      </span>
                      <p className="font-bold">{formatINR(prop.price)}</p>
                    </div>
                    <div>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Road Access
                      </span>
                      <p className="flex items-center gap-1 font-medium">
                        <Route className="h-3 w-3" />
                        {prop.roadAccess}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Total Value
                      </span>
                      <p className="font-semibold">
                        {formatINR(prop.totalPriceInr)}
                      </p>
                    </div>
                  </div>

                  {(linkedAgent || linkedSeller) && (
                    <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-[var(--text-secondary)]">
                      {linkedSeller && (
                        <span>Seller: {linkedSeller.ownerName}</span>
                      )}
                      {linkedAgent && (
                        <span>• Broker: {linkedAgent.name}</span>
                      )}
                    </div>
                  )}

                  {/* Footer Actions (stopPropagation so buttons don't conflict with card click) */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3"
                  >
                    <a
                      href={waShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share WhatsApp
                    </a>

                    <div className="flex items-center gap-1">
                      {prop.googleMapsUrl && (
                        <a
                          href={prop.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open in Google Maps"
                          className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProperty(prop);
                          setFormOpen(true);
                        }}
                        aria-label={`Edit ${prop.propertyCode}`}
                        className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {role === "admin" && (
                        <button
                          type="button"
                          onClick={() => deleteProperty(prop.id)}
                          aria-label={`Delete ${prop.propertyCode}`}
                          className="rounded-full p-1.5 text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* FULL PROPERTY DETAILS MODAL */}
      <Modal
        open={Boolean(detailProperty)}
        onClose={() => setDetailPropertyId(null)}
        title={
          detailProperty
            ? `${detailProperty.propertyCode}: ${detailProperty.title}`
            : ""
        }
        subtitle={
          detailProperty
            ? `${detailProperty.location}, ${detailProperty.district} • ${detailProperty.propertyType}`
            : ""
        }
        maxWidthClass="max-w-4xl"
      >
        {detailProperty && (() => {
          const seller = sellers.find(
            (s) => s.id === detailProperty.linkedSellerId
          );
          const agent = agents.find(
            (a) => a.id === detailProperty.linkedAgentId
          );
          const sqft = Math.round(detailProperty.areaCents * 435.6);

          return (
            <div className="space-y-6 text-sm">
              {/* 1. Photo Gallery + Upload Photos */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Photos ({detailProperty.images.length})
                  </h2>
                  <div>
                    <input
                      ref={modalFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleUploadPhotosToDetail}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => modalFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface-muted)] px-3 py-1 text-xs font-semibold hover:bg-[var(--bg-surface-hover)]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Add Photos
                    </button>
                  </div>
                </div>

                {detailProperty.images.length > 0 ? (
                  <div className="space-y-2.5">
                    <img
                      src={
                        detailProperty.images[activePhotoIdx] ??
                        detailProperty.images[0]
                      }
                      alt={detailProperty.title}
                      className="h-64 w-full rounded-2xl object-cover"
                    />
                    {detailProperty.images.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {detailProperty.images.map((img, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setActivePhotoIdx(i)}
                            className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                              activePhotoIdx === i
                                ? "border-[#141414]"
                                : "border-transparent opacity-70 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={img}
                              alt={`Thumbnail ${i + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex h-36 items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                    No photos uploaded yet. Click &ldquo;Add Photos&rdquo; to
                    upload.
                  </div>
                )}
              </div>

              {/* Description */}
              {detailProperty.description && (
                <p className="rounded-2xl bg-[var(--bg-surface-muted)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {detailProperty.description}
                </p>
              )}

              {/* 2. Land Area (Acres / Cents / Sq.Ft) & Valuation */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-[#bcebd7] p-3.5 text-[#141414]">
                  <span className="text-[11px] font-medium opacity-75">
                    Total Acres
                  </span>
                  <p className="mt-0.5 text-lg font-bold">
                    {detailProperty.areaAcres.toFixed(2)} Acres
                  </p>
                </div>
                <div className="rounded-2xl bg-[#f9d9b8] p-3.5 text-[#141414]">
                  <span className="text-[11px] font-medium opacity-75">
                    Total Cents
                  </span>
                  <p className="mt-0.5 text-lg font-bold">
                    {detailProperty.areaCents} Cents
                  </p>
                </div>
                <div className="rounded-2xl bg-[#dcd5f9] p-3.5 text-[#141414]">
                  <span className="text-[11px] font-medium opacity-75">
                    Approx. Sq.Ft
                  </span>
                  <p className="mt-0.5 text-lg font-bold">
                    {sqft.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#f6c8cc] p-3.5 text-[#141414]">
                  <span className="text-[11px] font-medium opacity-75">
                    Total Price
                  </span>
                  <p className="mt-0.5 text-lg font-bold">
                    {formatINR(detailProperty.totalPriceInr)}
                  </p>
                </div>
              </div>

              {/* 3. Aadharam Shape + Survey Details & Documents */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Aadharam / Plot Shape */}
                <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider">
                      Aadharam / Plot Shape
                    </h3>
                    <span className="rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-0.5 text-[11px] font-semibold">
                      {detailProperty.plotShape ?? "Rectangular"}
                    </span>
                  </div>
                  <PlotShapeDiagram
                    shape={detailProperty.plotShape}
                    dimensions={detailProperty.plotDimensions}
                    roadAccess={detailProperty.roadAccess}
                  />
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div>
                      <span className="text-[10px] text-[var(--text-secondary)]">
                        Survey No.
                      </span>
                      <p className="font-semibold">
                        {detailProperty.surveyNumber || "—"}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-secondary)]">
                        Village
                      </span>
                      <p className="font-semibold">
                        {detailProperty.village || "—"}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-secondary)]">
                        Taluk
                      </span>
                      <p className="font-semibold">
                        {detailProperty.taluk || "—"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Available Legal Documents */}
                <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                      <FileCheck2 className="h-4 w-4" />
                      Available Documents
                    </h3>
                    <DocumentStatusBadge
                      status={
                        detailProperty.documentStatus ?? "Pending Verification"
                      }
                    />
                  </div>
                  {detailProperty.availableDocuments &&
                  detailProperty.availableDocuments.length > 0 ? (
                    <ul className="space-y-2 text-xs">
                      {detailProperty.availableDocuments.map((doc) => (
                        <li
                          key={doc}
                          className="flex items-center gap-2 rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2 font-medium"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          {doc}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                      No documents listed yet. Edit property to add documents.
                    </p>
                  )}
                </div>
              </div>

              {/* 4. Facilities & Amenities */}
              <div className="rounded-2xl border border-[var(--border-subtle)] p-4">
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider">
                  Facilities &amp; Highlights
                </h3>
                {detailProperty.facilities &&
                detailProperty.facilities.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {detailProperty.facilities.map((fac) => (
                      <span
                        key={fac}
                        className="rounded-full bg-[var(--bg-surface-muted)] px-3 py-1 text-xs font-medium"
                      >
                        {fac}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Road access: {detailProperty.roadAccess}
                  </p>
                )}
              </div>

              {/* 5. Linked Seller / Broker + Video + Maps + Share */}
              {(seller || agent) && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {seller && (
                    <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-muted)] p-3.5 text-xs">
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                          Property Owner / Seller
                        </span>
                        <p className="mt-0.5 font-bold">{seller.ownerName}</p>
                        <p className="text-[var(--text-secondary)]">
                          {seller.phone}
                        </p>
                      </div>
                      <a
                        href={`tel:${seller.phone}`}
                        className="rounded-full bg-[var(--bg-surface)] p-2"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                  {agent && (
                    <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-muted)] p-3.5 text-xs">
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                          Broker / Agent
                        </span>
                        <p className="mt-0.5 font-bold">
                          {agent.name} ({agent.agencyName})
                        </p>
                        <p className="text-[var(--text-secondary)]">
                          {agent.phone}
                        </p>
                      </div>
                      <a
                        href={`tel:${agent.phone}`}
                        className="rounded-full bg-[var(--bg-surface)] p-2"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex flex-wrap gap-2">
                  {detailProperty.googleMapsUrl && (
                    <a
                      href={detailProperty.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs font-semibold"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      Google Maps
                    </a>
                  )}
                  {detailProperty.videoUrls.map((v, i) => (
                    <a
                      key={i}
                      href={v}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs font-semibold"
                    >
                      <Video className="h-3.5 w-3.5 text-rose-500" />
                      Video {i + 1}
                    </a>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProperty(detailProperty);
                      setDetailPropertyId(null);
                      setFormOpen(true);
                    }}
                    className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
                  >
                    Edit Property
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      buildPropertyWhatsAppMessage(detailProperty)
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Share via WhatsApp
                  </a>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Add / Edit Property Modal */}
      <PropertyFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editingProperty}
        onSave={(data) => {
          if (editingProperty) updateProperty(editingProperty.id, data);
          else addProperty(data);
          setFormOpen(false);
        }}
      />
    </div>
  );
}

function PropertyFormModal({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial: Property | null;
  onSave: (data: Omit<Property, "id" | "propertyCode" | "createdAt">) => void;
}) {
  const { sellers, agents } = useCRM();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [district, setDistrict] = useState<KeralaDistrict>("Ernakulam");
  const [propertyType, setPropertyType] =
    useState<PropertyType>("Residential Land");
  const [status, setStatus] = useState<PropertyStatus>("Currently Selling");
  const [areaCents, setAreaCents] = useState("20");
  const [areaAcres, setAreaAcres] = useState("0.2");
  const [roadAccess, setRoadAccess] = useState<RoadAccessType>("Tar Road");
  const [price, setPrice] = useState("850000");
  const [pricingUnit, setPricingUnit] = useState<PricingUnit>("Per Cent");
  const [surveyNumber, setSurveyNumber] = useState("");
  const [village, setVillage] = useState("");
  const [taluk, setTaluk] = useState("");
  const [plotShape, setPlotShape] = useState<PlotShape>("Rectangular");
  const [plotDimensions, setPlotDimensions] = useState("");
  const [documentStatus, setDocumentStatus] =
    useState<DocumentStatus>("Clear Title");
  const [availableDocuments, setAvailableDocuments] = useState<string[]>([]);
  const [facilitiesText, setFacilitiesText] = useState("");
  const [linkedSellerId, setLinkedSellerId] = useState("");
  const [linkedAgentId, setLinkedAgentId] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [videoUrls, setVideoUrls] = useState("");

  React.useEffect(() => {
    setTitle(initial?.title ?? "");
    setDescription(initial?.description ?? "");
    setLocation(initial?.location ?? "");
    setDistrict(initial?.district ?? "Ernakulam");
    setPropertyType(initial?.propertyType ?? "Residential Land");
    setStatus(initial?.status ?? "Currently Selling");
    setAreaCents(String(initial?.areaCents ?? 20));
    setAreaAcres(String(initial?.areaAcres ?? 0.2));
    setRoadAccess(initial?.roadAccess ?? "Tar Road");
    setPrice(String(initial?.price ?? 850000));
    setPricingUnit(initial?.pricingUnit ?? "Per Cent");
    setSurveyNumber(initial?.surveyNumber ?? "");
    setVillage(initial?.village ?? "");
    setTaluk(initial?.taluk ?? "");
    setPlotShape(initial?.plotShape ?? "Rectangular");
    setPlotDimensions(initial?.plotDimensions ?? "");
    setDocumentStatus(initial?.documentStatus ?? "Clear Title");
    setAvailableDocuments(initial?.availableDocuments ?? []);
    setFacilitiesText(initial?.facilities?.join(", ") ?? "");
    setLinkedSellerId(initial?.linkedSellerId ?? "");
    setLinkedAgentId(initial?.linkedAgentId ?? "");
    setGoogleMapsUrl(initial?.googleMapsUrl ?? "");
    setUploadedImages(initial?.images ?? []);
    setImageUrlInput("");
    setVideoUrls(initial?.videoUrls.join(", ") ?? "");
  }, [initial, open]);

  const centsNum = Number(areaCents) || 0;
  const priceNum = Number(price) || 0;
  const totalPreview = computeTotalPriceInr(priceNum, pricingUnit, centsNum);

  const toggleDocument = (doc: string) => {
    setAvailableDocuments((prev) =>
      prev.includes(doc) ? prev.filter((d) => d !== doc) : [...prev, doc]
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const files = Array.from(e.target.files);
    const dataUrls = await Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.readAsDataURL(file);
          })
      )
    );
    setUploadedImages((prev) => [...prev, ...dataUrls]);
    e.target.value = "";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const extraUrls = imageUrlInput
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    onSave({
      title,
      description,
      location,
      district,
      propertyType,
      status,
      areaCents: centsNum,
      areaAcres: Number(areaAcres) || centsToAcres(centsNum),
      roadAccess,
      price: priceNum,
      pricingUnit,
      totalPriceInr: totalPreview,
      surveyNumber: surveyNumber || undefined,
      village: village || undefined,
      taluk: taluk || undefined,
      plotShape,
      plotDimensions: plotDimensions || undefined,
      documentStatus,
      availableDocuments,
      facilities: facilitiesText
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      linkedSellerId: linkedSellerId || undefined,
      linkedAgentId: linkedAgentId || undefined,
      googleMapsUrl: googleMapsUrl || undefined,
      images: [...uploadedImages, ...extraUrls],
      videoUrls: videoUrls
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      soldAt: status === "Sold Out" ? new Date().toISOString() : undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `Edit ${initial.propertyCode}` : "Add New Property"}
      subtitle="Full property details, Aadharam shape, documents, facilities & photos"
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">
              Property Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 25 Cents Residential Plot near Infopark"
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
            <span className="field-error">Property title is required.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Location *</label>
            <input
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Town / Panchayat / Landmark"
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
            <span className="field-error">Location is required.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">District</label>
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
          <div>
            <label className="mb-1 block text-xs font-medium">
              Inventory Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as PropertyStatus)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            >
              {PROPERTY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cents <-> Acres + Road Access */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Area (Cents)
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
              Area (Acres)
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
              Road Access
            </label>
            <select
              value={roadAccess}
              onChange={(e) =>
                setRoadAccess(e.target.value as RoadAccessType)
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            >
              {ROAD_ACCESS_TYPES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Aadharam Shape & Survey Info */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Aadharam Shape
            </label>
            <select
              value={plotShape}
              onChange={(e) => setPlotShape(e.target.value as PlotShape)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              {PLOT_SHAPES.map((ps) => (
                <option key={ps} value={ps}>
                  {ps}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Survey Number
            </label>
            <input
              value={surveyNumber}
              onChange={(e) => setSurveyNumber(e.target.value)}
              placeholder="Re-Sy 412/8"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Village</label>
            <input
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="e.g. Kakkanad"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Taluk</label>
            <input
              value={taluk}
              onChange={(e) => setTaluk(e.target.value)}
              placeholder="e.g. Kanayannur"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Plot Dimensions (Aadharam Measurements)
            </label>
            <input
              value={plotDimensions}
              onChange={(e) => setPlotDimensions(e.target.value)}
              placeholder="N: 32m • S: 32m • E: 31m • W: 31m"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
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
              {DOCUMENT_STATUSES.map((ds) => (
                <option key={ds} value={ds}>
                  {ds}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Available Documents Checklist */}
        <div>
          <label className="mb-1.5 block text-xs font-medium">
            Available Documents
          </label>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_DOCUMENTS.map((doc) => {
              const checked = availableDocuments.includes(doc);
              return (
                <button
                  key={doc}
                  type="button"
                  onClick={() => toggleDocument(doc)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    checked
                      ? "bg-[#141414] text-white"
                      : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
                  }`}
                >
                  {checked ? "✓ " : "+ "}
                  {doc}
                </button>
              );
            })}
          </div>
        </div>

        {/* Facilities */}
        <div>
          <label className="mb-1 block text-xs font-medium">
            Facilities &amp; Amenities (comma-separated)
          </label>
          <input
            value={facilitiesText}
            onChange={(e) => setFacilitiesText(e.target.value)}
            placeholder="KWA Water, 3-Phase Electricity, Compound Wall, Near Metro"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
          />
        </div>

        {/* Pricing */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Price (₹)</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Pricing Unit
            </label>
            <select
              value={pricingUnit}
              onChange={(e) => setPricingUnit(e.target.value as PricingUnit)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            >
              {PRICING_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col justify-center rounded-xl bg-[#bcebd7] px-3 py-2 text-[#141414]">
            <span className="text-[10px] font-semibold uppercase">
              Computed Total
            </span>
            <span className="text-sm font-bold">{formatINR(totalPreview)}</span>
          </div>
        </div>

        {/* Photo Upload & URLs */}
        <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] p-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold">
              Property Photos ({uploadedImages.length} attached)
            </label>
            <label className="cursor-pointer rounded-full bg-[#141414] px-3 py-1 text-[11px] font-semibold text-white">
              Upload Photos
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
          {uploadedImages.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pt-1">
              {uploadedImages.map((src, i) => (
                <div key={i} className="relative h-14 w-20 shrink-0">
                  <img
                    src={src}
                    alt={`Uploaded ${i + 1}`}
                    className="h-full w-full rounded-lg object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setUploadedImages((prev) =>
                        prev.filter((_, idx) => idx !== i)
                      )
                    }
                    className="absolute -right-1 -top-1 rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
          <input
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            placeholder="Or paste extra image URLs (comma-separated)"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs outline-none"
          />
        </div>

        {/* Linked Seller / Agent */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Linked Seller
            </label>
            <select
              value={linkedSellerId}
              onChange={(e) => setLinkedSellerId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              <option value="">— None —</option>
              {sellers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ownerName} ({s.district})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Linked Agent / Broker
            </label>
            <select
              value={linkedAgentId}
              onChange={(e) => setLinkedAgentId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              <option value="">— Direct / None —</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.agencyName})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Google Maps URL
            </label>
            <input
              type="url"
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/?q=..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Video Links (comma-separated)
            </label>
            <input
              value={videoUrls}
              onChange={(e) => setVideoUrls(e.target.value)}
              placeholder="https://youtube.com/..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-full bg-[#141414] px-5 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            {initial ? "Save Property" : "Create Property"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
