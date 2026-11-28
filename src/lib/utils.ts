import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { BuyerLead, PricingUnit, Property } from "@/types/crm";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Convert Cents to Acres (100 Cents = 1 Acre) */
export function centsToAcres(cents: number): number {
  if (!Number.isFinite(cents) || cents <= 0) return 0;
  return Number((cents / 100).toFixed(4));
}

/** Convert Acres to Cents (1 Acre = 100 Cents) */
export function acresToCents(acres: number): number {
  if (!Number.isFinite(acres) || acres <= 0) return 0;
  return Number((acres * 100).toFixed(2));
}

/** Compute total price in INR from unit price and area */
export function computeTotalPriceInr(
  price: number,
  pricingUnit: PricingUnit,
  areaCents: number
): number {
  if (!Number.isFinite(price) || price <= 0) return 0;
  if (pricingUnit === "Per Cent") return Math.round(price * areaCents);
  if (pricingUnit === "Per Acre") return Math.round(price * (areaCents / 100));
  return Math.round(price);
}

/** Format INR into readable Lakhs / Crores or standard Indian numbering */
export function formatINR(amount: number, compact = true): string {
  if (!Number.isFinite(amount) || amount <= 0) return "₹0";
  if (compact) {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2).replace(/\.00$/, "")} Cr`;
    }
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2).replace(/\.00$/, "")} L`;
    }
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Format land area clearly with Cents and Acres */
export function formatLandArea(cents: number, acres?: number): string {
  const computedAcres = acres ?? centsToAcres(cents);
  if (cents >= 100) {
    return `${computedAcres.toFixed(2).replace(/\.00$/, "")} Acres (${cents} Cents)`;
  }
  return `${cents} Cents (${computedAcres.toFixed(2)} Acres)`;
}

/** Normalize Indian phone number for WhatsApp wa.me links */
export function getWhatsAppUrl(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized =
    digits.length === 10 ? `91${digits}` : digits.startsWith("91") ? digits : digits;
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Pre-formatted WhatsApp share message for a property */
export function buildPropertyWhatsAppMessage(property: Property): string {
  const lines = [
    `*${property.propertyCode}: ${property.title}*`,
    `📍 Location: ${property.location}, ${property.district}, Kerala`,
    `🏡 Type: ${property.propertyType}`,
    `📐 Land Area: ${formatLandArea(property.areaCents, property.areaAcres)}`,
    `🛣️ Road Access: ${property.roadAccess}`,
    `💰 Price: ${formatINR(property.price)} ${property.pricingUnit} (Total: ${formatINR(property.totalPriceInr)})`,
  ];
  if (property.googleMapsUrl) {
    lines.push(`🗺️ Maps: ${property.googleMapsUrl}`);
  }
  if (property.description) {
    lines.push("", property.description);
  }
  lines.push("", "Shared via *Prime Dealz Kerala*");
  return lines.join("\n");
}

/** Smart Property-Buyer Auto-Matching */
export interface MatchedPropertyResult {
  property: Property;
  score: number;
  reasons: string[];
}

export function matchPropertiesForBuyer(
  buyer: BuyerLead,
  properties: Property[]
): MatchedPropertyResult[] {
  const activeListings = properties.filter((p) => p.status === "Currently Selling");
  const buyerCents =
    buyer.preferredUnit === "Acres"
      ? acresToCents(buyer.areaAcres)
      : buyer.preferredUnit === "Sq.Ft" && buyer.areaSqft
      ? buyer.areaSqft / 435.6
      : buyer.areaCents;

  const results: MatchedPropertyResult[] = [];

  for (const prop of activeListings) {
    let score = 0;
    const reasons: string[] = [];

    // 1. District match (required or strong weight)
    if (prop.district === buyer.district) {
      score += 40;
      reasons.push(`District: ${prop.district}`);
    } else {
      continue;
    }

    // 2. Property type match
    if (prop.propertyType === buyer.propertyType) {
      score += 25;
      reasons.push(`Exact type: ${prop.propertyType}`);
    }

    // 3. Budget match (within +15% flexibility)
    if (
      buyer.budgetMax > 0 &&
      prop.totalPriceInr >= buyer.budgetMin * 0.8 &&
      prop.totalPriceInr <= buyer.budgetMax * 1.15
    ) {
      score += 20;
      reasons.push(`Within budget (${formatINR(prop.totalPriceInr)})`);
    }

    // 4. Land area match (within 40% range of requested cents)
    if (buyerCents > 0) {
      const ratio = prop.areaCents / buyerCents;
      if (ratio >= 0.6 && ratio <= 1.5) {
        score += 15;
        reasons.push(`Area match: ${prop.areaCents} Cents`);
      }
    }

    if (score >= 40) {
      results.push({ property: prop, score, reasons });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

/** Check if an ISO date string is today */
export function isToday(isoDate?: string): boolean {
  if (!isoDate) return false;
  const d = new Date(isoDate);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

/** Format date/time nicely */
export function formatDateTime(isoDate?: string): string {
  if (!isoDate) return "—";
  const d = new Date(isoDate);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Export array of objects to CSV and trigger browser download */
export function exportToCSV(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: unknown) => {
    const str = Array.isArray(val) ? val.join("; ") : String(val ?? "");
    const safe = str.replace(/"/g, '""');
    return /[",\n]/.test(safe) ? `"${safe}"` : safe;
  };
  const csvContent = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Simple RFC-4180-compatible CSV parser for bulk lead import */
export function parseCSV(text: string): Record<string, string>[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseLine(line);
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = values[idx] ?? "";
    });
    return record;
  });
}
