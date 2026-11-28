"use client";

import React, { useState } from "react";
import { CheckCircle2, MapPin, Printer, Upload } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { KERALA_DISTRICTS, ROAD_ACCESS_TYPES } from "@/lib/constants";
import { acresToCents, centsToAcres, formatINR } from "@/lib/utils";
import type { KeralaDistrict, PlotShape, RoadAccessType } from "@/types/crm";

const PLOT_SHAPES: PlotShape[] = [
  "Rectangular",
  "Square",
  "L-Shape",
  "Corner Plot",
  "Irregular",
];

const DOC_OPTIONS = [
  "Original Aadharam (Title Deed)",
  "Land Tax Receipt (Karam)",
  "Encumbrance Certificate (EC)",
  "Possession Certificate",
  "Location Sketch",
  "Thandaper Account",
  "Building Permit / Occupancy",
  "Data Bank Exclusion (Purayidam)",
];

function extractMapCoords(url: string): { lat: string; lng: string } | null {
  const match = url.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (!match) return null;
  return { lat: match[1], lng: match[2] };
}

export default function NotepadPage() {
  const { properties, sellers } = useCRM();

  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [personName, setPersonName] = useState("Adv. Radhakrishnan Nair");
  const [phone, setPhone] = useState("+91 94470 33221");
  const [propertyTitle, setPropertyTitle] = useState(
    "25 Cents Prime Residential Plot near Infopark"
  );
  const [location, setLocation] = useState("Kakkanad, Infopark Phase 2");
  const [district, setDistrict] = useState<KeralaDistrict>("Ernakulam");
  const [areaCents, setAreaCents] = useState("25");
  const [areaAcres, setAreaAcres] = useState("0.25");
  const [priceText, setPriceText] = useState("₹9.5 L / Cent (Total ₹2.38 Cr)");
  const [roadAccess, setRoadAccess] = useState<RoadAccessType>("Tar Road");
  const [surveyNumber, setSurveyNumber] = useState("Re-Sy 412/8-2");
  const [village, setVillage] = useState("Kakkanad");
  const [plotShape, setPlotShape] = useState<PlotShape>("Square");
  const [plotDimensions, setPlotDimensions] = useState(
    "N: 32m • S: 32m • E: 31.5m • W: 31.5m"
  );
  const [googleMapsUrl, setGoogleMapsUrl] = useState(
    "https://maps.google.com/?q=10.0159,76.3419"
  );
  const [documents, setDocuments] = useState<string[]>([
    "Original Aadharam (Title Deed)",
    "Land Tax Receipt (Karam)",
    "Encumbrance Certificate (EC)",
    "Possession Certificate",
    "Location Sketch",
  ]);
  const [photos, setPhotos] = useState<string[]>([
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop",
  ]);
  const [notes, setNotes] = useState(
    "Levelled residential plot with 6m tar road frontage, compound wall, and KWA water connection. Clear title ready for immediate registration."
  );

  const loadFromProperty = (propId: string) => {
    setSelectedPropertyId(propId);
    const prop = properties.find((p) => p.id === propId);
    if (!prop) return;
    const seller = sellers.find((s) => s.id === prop.linkedSellerId);
    setPersonName(seller?.ownerName ?? "Property Owner");
    setPhone(seller?.phone ?? "");
    setPropertyTitle(prop.title);
    setLocation(prop.location);
    setDistrict(prop.district);
    setAreaCents(String(prop.areaCents));
    setAreaAcres(String(prop.areaAcres));
    setPriceText(
      `${formatINR(prop.price)} ${prop.pricingUnit} (Total: ${formatINR(prop.totalPriceInr)})`
    );
    setRoadAccess(prop.roadAccess);
    setSurveyNumber(prop.surveyNumber ?? "");
    setVillage(prop.village ?? "");
    setPlotShape(prop.plotShape ?? "Rectangular");
    setPlotDimensions(prop.plotDimensions ?? "");
    setGoogleMapsUrl(prop.googleMapsUrl ?? "");
    setDocuments(prop.availableDocuments ?? []);
    setPhotos(prop.images ?? []);
    setNotes(prop.description ?? "");
  };

  const toggleDoc = (doc: string) => {
    setDocuments((prev) =>
      prev.includes(doc) ? prev.filter((d) => d !== doc) : [...prev, doc]
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setPhotos((prev) => [...prev, ...dataUrls]);
    e.target.value = "";
  };

  const coords = extractMapCoords(googleMapsUrl);
  const centsNum = Number(areaCents) || 0;
  const sqft = Math.round(centsNum * 435.6);

  return (
    <div className="space-y-5">
      {/* Top Bar (Hidden on Print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Property Notepad &amp; Print Sheet
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Fill or load property details, attach photos &amp; map, and export
            or print a clean A4 sheet
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-[#141414] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-90"
        >
          <Printer className="h-4 w-4" />
          Export / Print PDF
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT NOTEPAD FORM (Hidden on Print) */}
        <section className="no-print space-y-4 rounded-3xl bg-[var(--bg-rail)] p-5 xl:col-span-5">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Quick-Fill from Property Inventory (Optional)
            </label>
            <select
              value={selectedPropertyId}
              onChange={(e) => loadFromProperty(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium outline-none"
            >
              <option value="">— Custom Notepad Entry —</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.propertyCode} — {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Owner / Client Name
              </label>
              <input
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Contact Phone
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">
                Property Title
              </label>
              <input
                value={propertyTitle}
                onChange={(e) => setPropertyTitle(e.target.value)}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Location
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                District
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value as KeralaDistrict)}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              >
                {KERALA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Cents</label>
              <input
                type="number"
                step="0.01"
                value={areaCents}
                onChange={(e) => {
                  setAreaCents(e.target.value);
                  setAreaAcres(String(centsToAcres(Number(e.target.value))));
                }}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Acres</label>
              <input
                type="number"
                step="0.001"
                value={areaAcres}
                onChange={(e) => {
                  setAreaAcres(e.target.value);
                  setAreaCents(String(acresToCents(Number(e.target.value))));
                }}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Road Access
              </label>
              <select
                value={roadAccess}
                onChange={(e) =>
                  setRoadAccess(e.target.value as RoadAccessType)
                }
                className="w-full rounded-xl bg-[var(--bg-surface)] px-2 py-2 text-xs outline-none"
              >
                {ROAD_ACCESS_TYPES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Price / Rate Summary
              </label>
              <input
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Aadharam Shape
              </label>
              <select
                value={plotShape}
                onChange={(e) => setPlotShape(e.target.value as PlotShape)}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              >
                {PLOT_SHAPES.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Survey No. &amp; Village
              </label>
              <input
                value={`${surveyNumber}${village ? ` • ${village}` : ""}`}
                onChange={(e) => {
                  const [sy, vil] = e.target.value.split("•");
                  setSurveyNumber((sy ?? "").trim());
                  setVillage((vil ?? "").trim());
                }}
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Google Maps Link (with coords)
              </label>
              <input
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/?q=10.0159,76.3419"
                className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
              />
            </div>
          </div>

          {/* Documents Checklist */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Documents Included
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DOC_OPTIONS.map((doc) => {
                const active = documents.includes(doc);
                return (
                  <button
                    key={doc}
                    type="button"
                    onClick={() => toggleDoc(doc)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      active
                        ? "bg-[#141414] text-white"
                        : "bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {doc}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Photos */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold">
                Photos ({photos.length})
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#141414] px-3 py-1 text-[11px] font-semibold text-white">
                <Upload className="h-3 w-3" />
                Add Photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
            {photos.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((src, idx) => (
                  <div key={idx} className="relative h-12 w-16 shrink-0">
                    <img
                      src={src}
                      alt={`Photo ${idx + 1}`}
                      className="h-full w-full rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute -right-1 -top-1 rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notepad Remarks */}
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Notepad / Property Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
            />
          </div>
        </section>

        {/* RIGHT PRINTABLE A4 PROPERTY SHEET */}
        <section className="print-sheet rounded-3xl border border-[var(--border-subtle)] bg-white p-6 text-[#141414] shadow-sm xl:col-span-7">
          {/* Header with Company Logo */}
          <div className="flex items-center justify-between border-b border-[#ebe3d9] pb-4">
            <div className="flex items-center gap-3">
              <img
                src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.png`}
                alt="Prime Dealz"
                className="h-11 w-11 object-contain"
              />
              <div>
                <h2 className="text-lg font-bold tracking-tight">
                  Prime Dealz Kerala
                </h2>
                <p className="text-[11px] text-[#6b655e]">
                  Property Fact Sheet &amp; Document Summary
                </p>
              </div>
            </div>
            <div className="text-right text-xs">
              <p className="font-bold">{personName || "—"}</p>
              <p className="text-[#6b655e]">{phone || "—"}</p>
            </div>
          </div>

          {/* Property Title & Location */}
          <div className="mt-4">
            <h3 className="text-xl font-bold">{propertyTitle}</h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#6b655e]">
              <MapPin className="h-3.5 w-3.5" />
              {location}, {district}, Kerala
            </p>
          </div>

          {/* Area & Price Strip */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-[#bcebd7] p-3">
              <span className="text-[10px] font-semibold uppercase opacity-75">
                Land (Cents)
              </span>
              <p className="text-base font-bold">{areaCents} Cents</p>
            </div>
            <div className="rounded-2xl bg-[#f9d9b8] p-3">
              <span className="text-[10px] font-semibold uppercase opacity-75">
                Land (Acres)
              </span>
              <p className="text-base font-bold">
                {Number(areaAcres).toFixed(2)} Acres
              </p>
            </div>
            <div className="rounded-2xl bg-[#dcd5f9] p-3">
              <span className="text-[10px] font-semibold uppercase opacity-75">
                Approx. Sq.Ft
              </span>
              <p className="text-base font-bold">
                {sqft.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-2xl bg-[#f6c8cc] p-3">
              <span className="text-[10px] font-semibold uppercase opacity-75">
                Road Access
              </span>
              <p className="text-base font-bold">{roadAccess}</p>
            </div>
          </div>

          <div className="mt-3 rounded-2xl bg-[#f5efe9] px-4 py-2.5 text-xs font-semibold">
            Pricing: <span className="font-bold">{priceText}</span>
          </div>

          {/* Photos Grid */}
          {photos.length > 0 && (
            <div className="mt-4">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6b655e]">
                Property Photos
              </h4>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {photos.slice(0, 6).map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Property photo ${i + 1}`}
                    className="h-32 w-full rounded-xl object-cover"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Map Preview + Aadharam Shape */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Location Map Card */}
            <div className="rounded-2xl border border-[#ebe3d9] p-3.5">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6b655e]">
                Location Map
              </h4>
              {coords ? (
                <div className="space-y-2">
                  <iframe
                    title="Property Location Map"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(coords.lng) - 0.01},${Number(coords.lat) - 0.01},${Number(coords.lng) + 0.01},${Number(coords.lat) + 0.01}&layer=mapnik&marker=${coords.lat},${coords.lng}`}
                    className="h-36 w-full rounded-xl border border-[#ebe3d9]"
                  />
                  <p className="truncate text-[10px] text-[#6b655e]">
                    GPS: {coords.lat}, {coords.lng} • {googleMapsUrl}
                  </p>
                </div>
              ) : (
                <div className="flex h-36 flex-col items-center justify-center rounded-xl bg-[#f5efe9] p-3 text-center text-xs text-[#6b655e]">
                  <MapPin className="mb-1 h-5 w-5" />
                  <p className="font-semibold">
                    {location}, {district}
                  </p>
                  {googleMapsUrl && (
                    <p className="mt-1 break-all text-[10px]">
                      {googleMapsUrl}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Aadharam Shape */}
            <div className="rounded-2xl border border-[#ebe3d9] p-3.5">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6b655e]">
                Aadharam Shape ({plotShape})
              </h4>
              <div className="flex flex-col items-center justify-center rounded-xl bg-[#f5efe9] p-3">
                <svg viewBox="0 0 200 110" className="h-24 w-full">
                  <rect
                    x="15"
                    y="88"
                    width="170"
                    height="12"
                    rx="3"
                    fill="#334155"
                  />
                  {plotShape === "Square" && (
                    <rect
                      x="55"
                      y="12"
                      width="90"
                      height="70"
                      rx="3"
                      fill="#bcebd7"
                      stroke="#141414"
                      strokeWidth="2"
                    />
                  )}
                  {plotShape === "Rectangular" && (
                    <rect
                      x="32"
                      y="16"
                      width="136"
                      height="66"
                      rx="3"
                      fill="#dcd5f9"
                      stroke="#141414"
                      strokeWidth="2"
                    />
                  )}
                  {plotShape === "L-Shape" && (
                    <path
                      d="M40 14 H105 V48 H160 V82 H40 Z"
                      fill="#f9d9b8"
                      stroke="#141414"
                      strokeWidth="2"
                    />
                  )}
                  {plotShape === "Corner Plot" && (
                    <rect
                      x="35"
                      y="14"
                      width="135"
                      height="68"
                      rx="3"
                      fill="#f6c8cc"
                      stroke="#141414"
                      strokeWidth="2"
                    />
                  )}
                  {plotShape === "Irregular" && (
                    <polygon
                      points="42,20 148,14 166,64 134,82 34,80"
                      fill="#bcebd7"
                      stroke="#141414"
                      strokeWidth="2"
                    />
                  )}
                </svg>
                <p className="mt-1 text-center text-[10px] font-medium text-[#6b655e]">
                  {plotDimensions || `Sy: ${surveyNumber} • ${village}`}
                </p>
              </div>
            </div>
          </div>

          {/* Documents Checklist */}
          <div className="mt-4 rounded-2xl border border-[#ebe3d9] p-3.5">
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6b655e]">
              Available Documents ({documents.length})
            </h4>
            <div className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
              {documents.map((doc) => (
                <div key={doc} className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  {doc}
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          {notes && (
            <div className="mt-4 rounded-2xl bg-[#f5efe9] p-3.5 text-xs leading-relaxed">
              <span className="font-bold">Notes: </span>
              {notes}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
