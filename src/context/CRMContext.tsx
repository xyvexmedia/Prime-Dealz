"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  INITIAL_AGENTS,
  INITIAL_BUYER_LEADS,
  INITIAL_ENQUIRIES,
  INITIAL_PROPERTIES,
  INITIAL_SELLER_LEADS,
  INITIAL_TRANSACTIONS,
} from "@/data/mockData";
import { TEAM_MEMBERS } from "@/lib/constants";
import type {
  Agent,
  BuyerLead,
  Enquiry,
  FinanceTransaction,
  KeralaDistrict,
  LeadQuality,
  Property,
  PropertyStatus,
  SellerLead,
  UserRole,
} from "@/types/crm";

export interface GlobalFilters {
  search: string;
  district: KeralaDistrict | "All";
  leadQuality: LeadQuality | "All";
  propertyStatus: PropertyStatus | "All";
  minCents: string;
  maxCents: string;
}

interface CRMContextValue {
  buyers: BuyerLead[];
  sellers: SellerLead[];
  properties: Property[];
  agents: Agent[];
  enquiries: Enquiry[];
  transactions: FinanceTransaction[];
  role: UserRole;
  setRole: (role: UserRole) => void;
  currentUser: (typeof TEAM_MEMBERS)[number];
  filters: GlobalFilters;
  setFilters: React.Dispatch<React.SetStateAction<GlobalFilters>>;
  resetFilters: () => void;

  // Buyer CRUD
  addBuyer: (buyer: Omit<BuyerLead, "id" | "createdAt">) => BuyerLead;
  updateBuyer: (id: string, patch: Partial<BuyerLead>) => void;
  deleteBuyer: (id: string) => void;
  bulkImportBuyers: (items: Omit<BuyerLead, "id" | "createdAt">[]) => void;

  // Seller CRUD
  addSeller: (seller: Omit<SellerLead, "id" | "createdAt">) => SellerLead;
  updateSeller: (id: string, patch: Partial<SellerLead>) => void;
  deleteSeller: (id: string) => void;
  bulkImportSellers: (items: Omit<SellerLead, "id" | "createdAt">[]) => void;

  // Property CRUD
  addProperty: (
    prop: Omit<Property, "id" | "propertyCode" | "createdAt">
  ) => Property;
  updateProperty: (id: string, patch: Partial<Property>) => void;
  deleteProperty: (id: string) => void;

  // Agent CRUD
  addAgent: (agent: Omit<Agent, "id" | "createdAt">) => Agent;
  updateAgent: (id: string, patch: Partial<Agent>) => void;
  deleteAgent: (id: string) => void;

  // Enquiry CRUD & Conversion
  addEnquiry: (
    enq: Omit<Enquiry, "id" | "createdAt" | "followUpLogs">
  ) => Enquiry;
  updateEnquiry: (id: string, patch: Partial<Enquiry>) => void;
  deleteEnquiry: (id: string) => void;
  addFollowUpLog: (enquiryId: string, note: string) => void;
  convertEnquiryToBuyer: (enquiryId: string) => BuyerLead | null;
  convertEnquiryToSeller: (enquiryId: string) => SellerLead | null;

  // Finance CRUD
  addTransaction: (
    tx: Omit<FinanceTransaction, "id" | "createdAt">
  ) => FinanceTransaction;
  deleteTransaction: (id: string) => void;
}

const DEFAULT_FILTERS: GlobalFilters = {
  search: "",
  district: "All",
  leadQuality: "All",
  propertyStatus: "All",
  minCents: "",
  maxCents: "",
};

const CRMContext = createContext<CRMContextValue | null>(null);

const STORAGE_KEY = "prime_dealz_crm_state_v1";

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const [buyers, setBuyers] = useState<BuyerLead[]>(INITIAL_BUYER_LEADS);
  const [sellers, setSellers] = useState<SellerLead[]>(INITIAL_SELLER_LEADS);
  const [properties, setProperties] = useState<Property[]>(INITIAL_PROPERTIES);
  const [agents, setAgents] = useState<Agent[]>(INITIAL_AGENTS);
  const [enquiries, setEnquiries] = useState<Enquiry[]>(INITIAL_ENQUIRIES);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>(
    INITIAL_TRANSACTIONS
  );
  const role: UserRole = "admin";
  const setRole = () => {};
  const [filters, setFilters] = useState<GlobalFilters>(DEFAULT_FILTERS);
  const [hydrated, setHydrated] = useState(false);

  // Load persisted state from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.buyers)) setBuyers(parsed.buyers);
        if (Array.isArray(parsed.sellers)) setSellers(parsed.sellers);
        if (Array.isArray(parsed.properties)) setProperties(parsed.properties);
        if (Array.isArray(parsed.agents)) setAgents(parsed.agents);
        if (Array.isArray(parsed.enquiries)) setEnquiries(parsed.enquiries);
        if (Array.isArray(parsed.transactions))
          setTransactions(parsed.transactions);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          buyers,
          sellers,
          properties,
          agents,
          enquiries,
          transactions,
          role,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [buyers, sellers, properties, agents, enquiries, transactions, role, hydrated]);

  const currentUser =
    role === "admin" ? TEAM_MEMBERS[0] : TEAM_MEMBERS[1];

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const makeId = (prefix: string) =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  // Buyers
  const addBuyer = (buyer: Omit<BuyerLead, "id" | "createdAt">) => {
    const newBuyer: BuyerLead = {
      ...buyer,
      id: makeId("buyer"),
      createdAt: new Date().toISOString(),
    };
    setBuyers((prev) => [newBuyer, ...prev]);
    return newBuyer;
  };
  const updateBuyer = (id: string, patch: Partial<BuyerLead>) =>
    setBuyers((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const deleteBuyer = (id: string) =>
    setBuyers((prev) => prev.filter((b) => b.id !== id));
  const bulkImportBuyers = (items: Omit<BuyerLead, "id" | "createdAt">[]) => {
    const nowIso = new Date().toISOString();
    const mapped = items.map((item) => ({
      ...item,
      id: makeId("buyer"),
      createdAt: nowIso,
    }));
    setBuyers((prev) => [...mapped, ...prev]);
  };

  // Sellers
  const addSeller = (seller: Omit<SellerLead, "id" | "createdAt">) => {
    const newSeller: SellerLead = {
      ...seller,
      id: makeId("seller"),
      createdAt: new Date().toISOString(),
    };
    setSellers((prev) => [newSeller, ...prev]);
    return newSeller;
  };
  const updateSeller = (id: string, patch: Partial<SellerLead>) =>
    setSellers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  const deleteSeller = (id: string) =>
    setSellers((prev) => prev.filter((s) => s.id !== id));
  const bulkImportSellers = (items: Omit<SellerLead, "id" | "createdAt">[]) => {
    const nowIso = new Date().toISOString();
    const mapped = items.map((item) => ({
      ...item,
      id: makeId("seller"),
      createdAt: nowIso,
    }));
    setSellers((prev) => [...mapped, ...prev]);
  };

  // Properties
  const addProperty = (
    prop: Omit<Property, "id" | "propertyCode" | "createdAt">
  ) => {
    const maxNum = properties.reduce((max, p) => {
      const n = parseInt(p.propertyCode.replace(/\D/g, ""), 10);
      return Number.isFinite(n) && n > max ? n : max;
    }, 0);
    const propertyCode = `PROP-${String(maxNum + 1).padStart(3, "0")}`;
    const newProp: Property = {
      ...prop,
      id: makeId("prop"),
      propertyCode,
      createdAt: new Date().toISOString(),
    };
    setProperties((prev) => [newProp, ...prev]);
    return newProp;
  };
  const updateProperty = (id: string, patch: Partial<Property>) =>
    setProperties((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  const deleteProperty = (id: string) =>
    setProperties((prev) => prev.filter((p) => p.id !== id));

  // Agents
  const addAgent = (agent: Omit<Agent, "id" | "createdAt">) => {
    const newAgent: Agent = {
      ...agent,
      id: makeId("agent"),
      createdAt: new Date().toISOString(),
    };
    setAgents((prev) => [newAgent, ...prev]);
    return newAgent;
  };
  const updateAgent = (id: string, patch: Partial<Agent>) =>
    setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const deleteAgent = (id: string) =>
    setAgents((prev) => prev.filter((a) => a.id !== id));

  // Enquiries
  const addEnquiry = (
    enq: Omit<Enquiry, "id" | "createdAt" | "followUpLogs">
  ) => {
    const newEnq: Enquiry = {
      ...enq,
      id: makeId("enq"),
      followUpLogs: [],
      createdAt: new Date().toISOString(),
    };
    setEnquiries((prev) => [newEnq, ...prev]);
    return newEnq;
  };
  const updateEnquiry = (id: string, patch: Partial<Enquiry>) =>
    setEnquiries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e))
    );
  const deleteEnquiry = (id: string) =>
    setEnquiries((prev) => prev.filter((e) => e.id !== id));

  const addFollowUpLog = (enquiryId: string, note: string) => {
    setEnquiries((prev) =>
      prev.map((e) =>
        e.id === enquiryId
          ? {
              ...e,
              followUpLogs: [
                {
                  id: makeId("log"),
                  note,
                  loggedBy: currentUser.name,
                  createdAt: new Date().toISOString(),
                },
                ...e.followUpLogs,
              ],
            }
          : e
      )
    );
  };

  const convertEnquiryToBuyer = (enquiryId: string) => {
    const enq = enquiries.find((e) => e.id === enquiryId);
    if (!enq) return null;
    const interestedProp = properties.find(
      (p) => p.id === enq.interestedPropertyId
    );
    const created = addBuyer({
      fullName: enq.enquirerName,
      phone: enq.contactNumber,
      whatsapp: enq.contactNumber,
      preferredLocations: interestedProp ? [interestedProp.location] : [],
      district: interestedProp?.district ?? "Ernakulam",
      propertyType: interestedProp?.propertyType ?? "Residential Land",
      areaCents: interestedProp?.areaCents ?? 15,
      areaAcres: interestedProp?.areaAcres ?? 0.15,
      preferredUnit: "Cents",
      budgetMin: interestedProp
        ? Math.round(interestedProp.totalPriceInr * 0.85)
        : 5000000,
      budgetMax: interestedProp
        ? Math.round(interestedProp.totalPriceInr * 1.1)
        : 15000000,
      leadQuality: "Hot",
      status: "New",
      assignedStaffId: enq.assignedMemberId,
      notes: `Converted from ${enq.source} enquiry: ${enq.generalRequirement}`,
      nextFollowupAt: enq.nextFollowupAt,
    });
    updateEnquiry(enquiryId, {
      status: "Converted",
      convertedToType: "buyer",
      convertedLeadId: created.id,
    });
    return created;
  };

  const convertEnquiryToSeller = (enquiryId: string) => {
    const enq = enquiries.find((e) => e.id === enquiryId);
    if (!enq) return null;
    const created = addSeller({
      ownerName: enq.enquirerName,
      phone: enq.contactNumber,
      whatsapp: enq.contactNumber,
      propertyLocation: "To be updated",
      district: "Ernakulam",
      areaCents: 20,
      areaAcres: 0.2,
      propertyType: "Residential Land",
      expectedPrice: 800000,
      pricingUnit: "Per Cent",
      documentStatus: "Pending Verification",
      leadQuality: "Warm",
      status: "New",
      assignedStaffId: enq.assignedMemberId,
      notes: `Converted from ${enq.source} enquiry: ${enq.generalRequirement}`,
      nextFollowupAt: enq.nextFollowupAt,
    });
    updateEnquiry(enquiryId, {
      status: "Converted",
      convertedToType: "seller",
      convertedLeadId: created.id,
    });
    return created;
  };

  const addTransaction = (
    tx: Omit<FinanceTransaction, "id" | "createdAt">
  ) => {
    const newTx: FinanceTransaction = {
      ...tx,
      id: makeId("fin"),
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [newTx, ...prev]);
    return newTx;
  };

  const deleteTransaction = (id: string) =>
    setTransactions((prev) => prev.filter((t) => t.id !== id));

  return (
    <CRMContext.Provider
      value={{
        buyers,
        sellers,
        properties,
        agents,
        enquiries,
        transactions,
        role,
        setRole,
        currentUser,
        filters,
        setFilters,
        resetFilters,
        addBuyer,
        updateBuyer,
        deleteBuyer,
        bulkImportBuyers,
        addSeller,
        updateSeller,
        deleteSeller,
        bulkImportSellers,
        addProperty,
        updateProperty,
        deleteProperty,
        addAgent,
        updateAgent,
        deleteAgent,
        addEnquiry,
        updateEnquiry,
        deleteEnquiry,
        addFollowUpLog,
        convertEnquiryToBuyer,
        convertEnquiryToSeller,
        addTransaction,
        deleteTransaction,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
}

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) throw new Error("useCRM must be used within CRMProvider");
  return ctx;
}
