import type {
  DocumentStatus,
  LeadQuality,
  PropertyStatus,
} from "@/types/crm";

export function LeadQualityBadge({ quality }: { quality: LeadQuality }) {
  const styles: Record<LeadQuality, string> = {
    Hot: "bg-[#f6c8cc] text-[#5e1b22]",
    Warm: "bg-[#f9d9b8] text-[#5e3814]",
    Cold: "bg-[#dcd5f9] text-[#2e2459]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${styles[quality]}`}
    >
      {quality}
    </span>
  );
}

export function PropertyStatusBadge({ status }: { status: PropertyStatus }) {
  const styles: Record<PropertyStatus, string> = {
    "To Buy": "bg-[#dcd5f9] text-[#2e2459]",
    "Currently Selling": "bg-[#bcebd7] text-[#124734]",
    "Under Offer": "bg-[#f9d9b8] text-[#5e3814]",
    "Sold Out": "bg-[#141414] text-white",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  const styles: Record<DocumentStatus, string> = {
    "Clear Title": "bg-[#bcebd7] text-[#124734]",
    "Pending Verification": "bg-[#f9d9b8] text-[#5e3814]",
    "Encumbrance Issue": "bg-[#f6c8cc] text-[#5e1b22]",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function StatusPill({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
      {status}
    </span>
  );
}
