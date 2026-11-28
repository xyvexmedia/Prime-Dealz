"use client";

import React, { useMemo, useState } from "react";
import {
  Ban,
  Building2,
  CheckCircle2,
  Edit3,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { KERALA_DISTRICTS } from "@/lib/constants";
import { getWhatsAppUrl } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import type { Agent, KeralaDistrict } from "@/types/crm";

export default function AgentsPage() {
  const {
    agents,
    properties,
    filters,
    role,
    addAgent,
    updateAgent,
    deleteAgent,
  } = useCRM();

  const [formOpen, setFormOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [showBlacklisted, setShowBlacklisted] = useState(true);

  const filteredAgents = useMemo(() => {
    const q = filters.search.toLowerCase();
    return agents.filter((a) => {
      if (!showBlacklisted && a.isBlacklisted) return false;
      if (
        filters.district !== "All" &&
        !a.primaryDistricts.includes(filters.district)
      )
        return false;
      if (q) {
        const hay = `${a.name} ${a.agencyName} ${a.phone} ${a.operatingLocations.join(" ")} ${a.specialization}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [agents, filters, showBlacklisted]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Agents & Brokers Directory
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            External local brokers across Kerala with commission terms, ratings,
            and referred property counts
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={showBlacklisted}
              onChange={(e) => setShowBlacklisted(e.target.checked)}
              className="accent-emerald-600"
            />
            Show Blacklisted
          </label>
          <button
            type="button"
            onClick={() => {
              setEditingAgent(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#141414] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Agent / Broker
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredAgents.map((agent) => {
          const referredCount = properties.filter(
            (p) => p.linkedAgentId === agent.id
          ).length;

          return (
            <div
              key={agent.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 transition-all ${
                agent.isBlacklisted
                  ? "border-rose-500/30 bg-rose-500/5 opacity-85"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold">{agent.name}</h2>
                      {agent.isBlacklisted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                          <Ban className="h-3 w-3" /> Blacklisted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-[#141414] dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      {agent.agencyName || "Independent Broker"}
                    </p>
                  </div>

                  {/* Rating */}
                  <div className="flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {agent.rating.toFixed(1)}
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  <p className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#141414]" />
                    <span>
                      <strong>Districts:</strong>{" "}
                      {agent.primaryDistricts.join(", ")}
                    </span>
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    <strong>Locations:</strong>{" "}
                    {agent.operatingLocations.join(", ")}
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    <strong>Specialization:</strong> {agent.specialization}
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    <strong>Commission:</strong> {agent.commissionTerms}
                  </p>
                </div>

                {agent.notes && (
                  <p className="mt-3 rounded-xl bg-[var(--bg-surface-muted)]/70 p-2.5 text-xs text-[var(--text-secondary)]">
                    {agent.notes}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]">
                  <Building2 className="h-3.5 w-3.5" />
                  {referredCount} Properties Referred
                </span>

                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${agent.phone}`}
                    aria-label={`Call ${agent.name}`}
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-sky-600 hover:bg-[var(--bg-surface-muted)]"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                  <a
                    href={getWhatsAppUrl(agent.whatsapp || agent.phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`WhatsApp ${agent.name}`}
                    className="rounded-lg bg-[#141414] p-1.5 text-white hover:opacity-90"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      updateAgent(agent.id, {
                        isBlacklisted: !agent.isBlacklisted,
                      })
                    }
                    title={
                      agent.isBlacklisted
                        ? "Restore Active Status"
                        : "Blacklist Agent"
                    }
                    className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-surface-muted)]"
                  >
                    {agent.isBlacklisted ? "Activate" : "Blacklist"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAgent(agent);
                      setFormOpen(true);
                    }}
                    aria-label={`Edit ${agent.name}`}
                    className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  {role === "admin" && (
                    <button
                      type="button"
                      onClick={() => deleteAgent(agent.id)}
                      aria-label={`Delete ${agent.name}`}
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

      <AgentFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editingAgent}
        onSave={(data) => {
          if (editingAgent) updateAgent(editingAgent.id, data);
          else addAgent(data);
          setFormOpen(false);
        }}
      />
    </div>
  );
}

function AgentFormModal({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial: Agent | null;
  onSave: (data: Omit<Agent, "id" | "createdAt">) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [agencyName, setAgencyName] = useState(initial?.agencyName ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(initial?.whatsapp ?? "");
  const [locations, setLocations] = useState(
    initial?.operatingLocations.join(", ") ?? ""
  );
  const [primaryDistricts, setPrimaryDistricts] = useState<KeralaDistrict[]>(
    initial?.primaryDistricts ?? ["Ernakulam"]
  );
  const [specialization, setSpecialization] = useState(
    initial?.specialization ?? "Residential Plots & Homes"
  );
  const [commissionTerms, setCommissionTerms] = useState(
    initial?.commissionTerms ?? "2% Standard"
  );
  const [rating, setRating] = useState(String(initial?.rating ?? 4.5));
  const [notes, setNotes] = useState(initial?.notes ?? "");

  React.useEffect(() => {
    setName(initial?.name ?? "");
    setAgencyName(initial?.agencyName ?? "");
    setPhone(initial?.phone ?? "");
    setWhatsapp(initial?.whatsapp ?? "");
    setLocations(initial?.operatingLocations.join(", ") ?? "");
    setPrimaryDistricts(initial?.primaryDistricts ?? ["Ernakulam"]);
    setSpecialization(initial?.specialization ?? "Residential Plots & Homes");
    setCommissionTerms(initial?.commissionTerms ?? "2% Standard");
    setRating(String(initial?.rating ?? 4.5));
    setNotes(initial?.notes ?? "");
  }, [initial, open]);

  const toggleDistrict = (d: KeralaDistrict) => {
    setPrimaryDistricts((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name,
      agencyName,
      phone,
      whatsapp: whatsapp || phone,
      operatingLocations: locations
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      primaryDistricts:
        primaryDistricts.length > 0 ? primaryDistricts : ["Ernakulam"],
      specialization,
      commissionTerms,
      rating: Math.min(5, Math.max(1, Number(rating) || 4)),
      isBlacklisted: initial?.isBlacklisted ?? false,
      notes,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "Edit Agent / Broker" : "Add Agent / Broker"}
      subtitle="Manage external broker districts, commission terms, and trust rating"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Agent Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
            <span className="field-error">Agent name is required.</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Agency Name
            </label>
            <input
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Phone *</label>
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
            <label className="mb-1 block text-xs font-medium">WhatsApp</label>
            <input
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium">
            Primary Kerala Districts (Multi-select)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {KERALA_DISTRICTS.map((d) => {
              const selected = primaryDistricts.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDistrict(d)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    selected
                      ? "border-[#141414] bg-[#141414] text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Operating Locations
            </label>
            <input
              value={locations}
              onChange={(e) => setLocations(e.target.value)}
              placeholder="Kakkanad, Aluva"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Commission Terms
            </label>
            <input
              value={commissionTerms}
              onChange={(e) => setCommissionTerms(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Rating (1 - 5)
            </label>
            <input
              type="number"
              step="0.1"
              min="1"
              max="5"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Specialization
          </label>
          <input
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
          />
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
            {initial ? "Save Agent" : "Create Agent"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
