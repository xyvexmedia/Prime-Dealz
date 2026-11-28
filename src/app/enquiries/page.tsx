"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  CalendarClock,
  CheckCircle2,
  MessageCircle,
  MessageSquarePlus,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { ENQUIRY_SOURCES, TEAM_MEMBERS } from "@/lib/constants";
import { formatDateTime, getWhatsAppUrl } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import type { Enquiry, EnquirySource } from "@/types/crm";

export default function EnquiriesPage() {
  const {
    enquiries,
    properties,
    filters,
    role,
    addEnquiry,
    deleteEnquiry,
    addFollowUpLog,
    convertEnquiryToBuyer,
    convertEnquiryToSeller,
  } = useCRM();

  const [formOpen, setFormOpen] = useState(false);
  const [selectedEnquiryId, setSelectedEnquiryId] = useState<string | null>(
    null
  );
  const [noteText, setNoteText] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const filteredEnquiries = useMemo(() => {
    const q = filters.search.toLowerCase();
    return enquiries.filter((e) => {
      if (!q) return true;
      const prop = properties.find((p) => p.id === e.interestedPropertyId);
      const hay = `${e.enquirerName} ${e.contactNumber} ${e.source} ${e.generalRequirement} ${prop?.propertyCode ?? ""} ${prop?.title ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [enquiries, properties, filters.search]);

  const selectedEnquiry = useMemo(
    () => enquiries.find((e) => e.id === selectedEnquiryId) ?? null,
    [enquiries, selectedEnquiryId]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiry || !noteText.trim()) return;
    addFollowUpLog(selectedEnquiry.id, noteText.trim());
    setNoteText("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Enquiries & Follow-up Tracker
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Centralized log for Meta Ads, Instagram, Website, Walk-ins & Calls
            with one-click lead conversion
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#141414] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Log New Enquiry
        </button>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-semibold text-[#141414] dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4" />
          {toastMsg}
        </div>
      )}

      <div className="space-y-3">
        {filteredEnquiries.map((enq) => {
          const prop = properties.find(
            (p) => p.id === enq.interestedPropertyId
          );
          const assignee = TEAM_MEMBERS.find(
            (m) => m.id === enq.assignedMemberId
          );

          return (
            <div
              key={enq.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs"
            >
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold">{enq.enquirerName}</h2>
                    <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                      {enq.source}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        enq.status === "Converted"
                          ? "bg-emerald-500/15 text-[#141414] dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {enq.status}
                      {enq.convertedToType
                        ? ` → ${enq.convertedToType.toUpperCase()}`
                        : ""}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)]">
                    {enq.contactNumber} • Assigned to{" "}
                    <strong>{assignee?.name ?? "Unassigned"}</strong>
                    {prop && (
                      <>
                        {" "}
                        • Interested in{" "}
                        <span className="font-mono font-semibold text-[#141414] dark:text-emerald-400">
                          {prop.propertyCode}
                        </span>{" "}
                        ({prop.title})
                      </>
                    )}
                  </p>

                  {enq.generalRequirement && (
                    <p className="text-sm text-[var(--text-primary)]">
                      {enq.generalRequirement}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-amber-500" />
                      Next Follow-up:{" "}
                      <strong className="text-[var(--text-primary)]">
                        {formatDateTime(enq.nextFollowupAt)}
                      </strong>
                    </span>
                    <span>
                      {enq.followUpLogs.length} follow-up note
                      {enq.followUpLogs.length === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${enq.contactNumber}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-surface-muted)]"
                  >
                    <Phone className="h-3.5 w-3.5 text-sky-600" />
                    Call
                  </a>
                  <a
                    href={getWhatsAppUrl(enq.contactNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl bg-[#141414] px-2.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedEnquiryId(enq.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5 text-[#141414]" />
                    Follow-up Log
                  </button>

                  {enq.status !== "Converted" && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          convertEnquiryToBuyer(enq.id);
                          showToast(
                            `Converted ${enq.enquirerName} to a Buyer Lead!`
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Convert to Buyer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          convertEnquiryToSeller(enq.id);
                          showToast(
                            `Converted ${enq.enquirerName} to a Seller Lead!`
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-violet-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Convert to Seller
                      </button>
                    </>
                  )}

                  {role === "admin" && (
                    <button
                      type="button"
                      onClick={() => deleteEnquiry(enq.id)}
                      aria-label={`Delete enquiry from ${enq.enquirerName}`}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Follow-up History Modal */}
      <Modal
        open={Boolean(selectedEnquiry)}
        onClose={() => setSelectedEnquiryId(null)}
        title={
          selectedEnquiry
            ? `Follow-up History — ${selectedEnquiry.enquirerName}`
            : ""
        }
        subtitle={
          selectedEnquiry
            ? `${selectedEnquiry.source} • ${selectedEnquiry.contactNumber}`
            : ""
        }
      >
        {selectedEnquiry && (
          <div className="space-y-4">
            <form onSubmit={handleAddNote} className="flex gap-2">
              <input
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Log call outcome, site visit feedback, or next step..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#141414] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Add Note
              </button>
            </form>

            <div className="space-y-2.5">
              {selectedEnquiry.followUpLogs.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                  No follow-up notes logged yet.
                </p>
              ) : (
                selectedEnquiry.followUpLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {log.loggedBy}
                      </span>
                      <span>{formatDateTime(log.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-sm">{log.note}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Log New Enquiry Modal */}
      <EnquiryFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSave={(data) => {
          addEnquiry(data);
          setFormOpen(false);
        }}
      />
    </div>
  );
}

function EnquiryFormModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (
    data: Omit<Enquiry, "id" | "createdAt" | "followUpLogs">
  ) => void;
}) {
  const { properties } = useCRM();
  const [enquirerName, setEnquirerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [source, setSource] = useState<EnquirySource>("Instagram/Facebook Ad");
  const [interestedPropertyId, setInterestedPropertyId] = useState("");
  const [generalRequirement, setGeneralRequirement] = useState("");
  const [assignedMemberId, setAssignedMemberId] = useState(TEAM_MEMBERS[0].id);
  const [nextFollowupAt, setNextFollowupAt] = useState("");

  React.useEffect(() => {
    if (open && !nextFollowupAt) {
      const d = new Date();
      d.setHours(d.getHours() + 2, 0, 0, 0);
      setNextFollowupAt(d.toISOString().slice(0, 16));
    }
  }, [open, nextFollowupAt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      enquirerName,
      contactNumber,
      source,
      interestedPropertyId: interestedPropertyId || undefined,
      generalRequirement,
      assignedMemberId,
      nextFollowupAt: new Date(nextFollowupAt).toISOString(),
      status: "Open",
    });
    setEnquirerName("");
    setContactNumber("");
    setGeneralRequirement("");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log New Enquiry"
      subtitle="Capture incoming leads from Meta Ads, Website, Walk-ins, or Calls"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Enquirer Name *
            </label>
            <input
              required
              value={enquirerName}
              onChange={(e) => setEnquirerName(e.target.value)}
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
            <span className="field-error">Name is required.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Contact Number *
            </label>
            <input
              required
              type="tel"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
            <span className="field-error">Contact number is required.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Enquiry Source
            </label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as EnquirySource)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            >
              {ENQUIRY_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Assigned Team Member
            </label>
            <select
              value={assignedMemberId}
              onChange={(e) => setAssignedMemberId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            >
              {TEAM_MEMBERS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Interested Property (Optional)
            </label>
            <select
              value={interestedPropertyId}
              onChange={(e) => setInterestedPropertyId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              <option value="">General Requirement</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.propertyCode} — {p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Next Follow-up Date & Time
            </label>
            <input
              type="datetime-local"
              value={nextFollowupAt}
              onChange={(e) => setNextFollowupAt(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            General Requirement / Notes
          </label>
          <textarea
            rows={2}
            value={generalRequirement}
            onChange={(e) => setGeneralRequirement(e.target.value)}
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
            Save Enquiry
          </button>
        </div>
      </form>
    </Modal>
  );
}
