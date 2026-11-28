"use client";

import React, { useMemo, useState } from "react";
import { Calculator, Download, MessageCircle, Plus, Trash2 } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { exportToCSV, formatINR } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import type { FinanceTransaction, TransactionType } from "@/types/crm";

const INCOME_CATEGORIES = [
  "Sales Commission",
  "Booking / Token Margin",
  "Direct Property Profit",
  "Consultation & Legal Fee",
  "Other Income",
];

const EXPENSE_CATEGORIES = [
  "Broker Payout",
  "Marketing & Meta Ads",
  "Office & Operations",
  "Legal & Documentation",
  "Site Visit & Travel",
  "Other Expense",
];

export default function FinancePage() {
  const { transactions, properties, filters, addTransaction, deleteTransaction } =
    useCRM();

  const [typeTab, setTypeTab] = useState<"All" | TransactionType>("All");
  const [formOpen, setFormOpen] = useState(false);

  const totalIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "Income")
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const totalExpense = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "Expense")
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const netProfit = totalIncome - totalExpense;
  const profitMargin =
    totalIncome > 0 ? Math.round((netProfit / totalIncome) * 100) : 0;

  const filteredTransactions = useMemo(() => {
    const q = filters.search.toLowerCase();
    return transactions
      .filter((t) => {
        if (typeTab !== "All" && t.type !== typeTab) return false;
        if (q) {
          const hay = `${t.title} ${t.category} ${t.linkedPropertyCode ?? ""} ${t.notes ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, typeTab, filters.search]);

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === "Expense")
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
      });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [transactions]);

  const handleExportCSV = () => {
    exportToCSV(
      "prime-dealz-finance.csv",
      filteredTransactions.map((t) => ({
        Date: t.date,
        Type: t.type,
        Category: t.category,
        Title: t.title,
        AmountINR: t.amount,
        PaymentMode: t.paymentMode,
        PropertyCode: t.linkedPropertyCode ?? "",
        Notes: t.notes ?? "",
      }))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Prime Dealz Finance
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Company Income, Expenses, Broker Payouts &amp; Net Profit Tracker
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
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Pastel Finance KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="pastel-card rounded-3xl bg-gradient-to-br from-[#bcebd7] to-[#a6e3c9] p-5 text-[#141414]">
          <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">
            Total Income
          </span>
          <div className="mt-3 text-3xl font-bold tracking-tight">
            {formatINR(totalIncome, false)}
          </div>
          <p className="mt-1 text-xs text-[#141414]/75">
            {transactions.filter((t) => t.type === "Income").length} income
            entries
          </p>
        </div>

        <div className="pastel-card rounded-3xl bg-gradient-to-br from-[#f6c8cc] to-[#f2b5bb] p-5 text-[#141414]">
          <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">
            Total Expenses
          </span>
          <div className="mt-3 text-3xl font-bold tracking-tight">
            {formatINR(totalExpense, false)}
          </div>
          <p className="mt-1 text-xs text-[#141414]/75">
            {transactions.filter((t) => t.type === "Expense").length} expense
            entries
          </p>
        </div>

        <div className="pastel-card rounded-3xl bg-gradient-to-br from-[#dcd5f9] to-[#cfc4f7] p-5 text-[#141414]">
          <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">
            Net Profit
          </span>
          <div className="mt-3 text-3xl font-bold tracking-tight">
            {formatINR(netProfit, false)}
          </div>
          <p className="mt-1 text-xs text-[#141414]/75">
            {netProfit >= 0 ? "Net positive balance" : "Net deficit"}
          </p>
        </div>

        <div className="pastel-card rounded-3xl bg-gradient-to-br from-[#fad8b4] to-[#f6c99b] p-5 text-[#141414]">
          <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">
            Profit Margin
          </span>
          <div className="mt-3 text-3xl font-bold tracking-tight">
            {profitMargin}%
          </div>
          <p className="mt-1 text-xs text-[#141414]/75">
            Ratio of Net Profit to Income
          </p>
        </div>
      </section>

      {/* Main Content: Transactions + Expense Breakdown */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Transactions Table */}
        <div className="space-y-4 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(["All", "Income", "Expense"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTypeTab(tab)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    typeTab === tab
                      ? "bg-[#141414] text-white"
                      : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--text-secondary)]">
              Showing {filteredTransactions.length} entries
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Company finance transactions table"
            className="table-wrapper rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            <table className="crm-table crm-table-responsive text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date &amp; Mode</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="transition-colors hover:bg-[var(--bg-surface-hover)]"
                  >
                    <th className="px-4 py-3 font-medium">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            tx.type === "Income"
                              ? "bg-[#bcebd7] text-[#124734]"
                              : "bg-[#f6c8cc] text-[#5e1b22]"
                          }`}
                        >
                          {tx.type}
                        </span>
                        <span className="font-semibold">{tx.title}</span>
                      </div>
                      {tx.notes && (
                        <p className="mt-0.5 text-xs font-normal text-[var(--text-secondary)]">
                          {tx.notes}
                        </p>
                      )}
                    </th>
                    <td data-label="Category" className="px-4 py-3 text-xs">
                      <div className="font-medium">{tx.category}</div>
                      {tx.linkedPropertyCode && (
                        <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                          {tx.linkedPropertyCode}
                        </span>
                      )}
                    </td>
                    <td data-label="Date & Mode" className="px-4 py-3 text-xs">
                      <div className="font-medium">{tx.date}</div>
                      <div className="text-[var(--text-secondary)]">
                        {tx.paymentMode}
                      </div>
                    </td>
                    <td
                      data-label="Amount"
                      className={`px-4 py-3 text-right font-bold ${
                        tx.type === "Income"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {tx.type === "Income" ? "+" : "-"}
                      {formatINR(tx.amount, false)}
                    </td>
                    <td data-label="Action" className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        aria-label={`Delete ${tx.title}`}
                        className="rounded-full p-1.5 text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Brokerage Commission Calculator + Expense Breakdown */}
        <aside className="space-y-5 xl:col-span-4">
          <BrokerageCalculatorCard
            onRecordIncome={(dealAmount, pct, commission) => {
              addTransaction({
                type: "Income",
                category: "Sales Commission",
                title: `Brokerage (${pct}% on ${formatINR(dealAmount)})`,
                amount: Math.round(commission),
                date: new Date().toISOString().slice(0, 10),
                paymentMode: "Bank Transfer",
                notes: `Calculated ${pct}% brokerage on ${formatINR(dealAmount, false)} sale.`,
              });
            }}
          />

          <div className="rounded-3xl bg-[var(--bg-rail)] p-5">
            <h2 className="text-base font-bold">Expense Breakdown</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Where company funds are spent
            </p>

            <div className="mt-4 space-y-3">
              {expenseByCategory.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                  No expenses recorded yet.
                </p>
              ) : (
                expenseByCategory.map(([cat, amt]) => {
                  const pct =
                    totalExpense > 0
                      ? Math.round((amt / totalExpense) * 100)
                      : 0;
                  return (
                    <div
                      key={cat}
                      className="rounded-2xl bg-[var(--bg-surface)] p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{cat}</span>
                        <span className="font-bold">
                          {formatINR(amt, false)} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#f6c8cc]"
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Add Transaction Modal */}
      <TransactionFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        properties={properties.map((p) => ({
          code: p.propertyCode,
          title: p.title,
        }))}
        onSave={(data) => {
          addTransaction(data);
          setFormOpen(false);
        }}
      />
    </div>
  );
}

function BrokerageCalculatorCard({
  onRecordIncome,
}: {
  onRecordIncome: (dealAmount: number, pct: number, commission: number) => void;
}) {
  const [dealValue, setDealValue] = useState("20000000"); // Default 2 Crore
  const [commissionPct, setCommissionPct] = useState("2"); // Default 2%
  const [subBrokerSplitPct, setSubBrokerSplitPct] = useState("0");
  const [savedToast, setSavedToast] = useState(false);

  const dealNum = Number(dealValue) || 0;
  const pctNum = Number(commissionPct) || 0;
  const splitNum = Math.min(100, Math.max(0, Number(subBrokerSplitPct) || 0));

  const totalBrokerage = (dealNum * pctNum) / 100;
  const subBrokerShare = (totalBrokerage * splitNum) / 100;
  const companyNetShare = totalBrokerage - subBrokerShare;

  const waQuoteUrl = `https://wa.me/?text=${encodeURIComponent(
    `Prime Dealz Kerala — Brokerage Quote\nProperty Sale Value: ${formatINR(dealNum, false)} (${formatINR(dealNum)})\nCommission Rate: ${pctNum}%\nTotal Brokerage Payable: ${formatINR(totalBrokerage, false)} (${formatINR(totalBrokerage)})`
  )}`;

  return (
    <div className="rounded-3xl bg-[#dcd5f9] p-5 text-[#141414]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white/90 p-2">
            <Calculator className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold">Brokerage Calculator</h2>
            <p className="text-[11px] opacity-75">
              Instant % commission calculator
            </p>
          </div>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[
          { label: "₹50 L", val: "5000000" },
          { label: "₹1 Cr", val: "10000000" },
          { label: "₹2 Cr", val: "20000000" },
          { label: "₹5 Cr", val: "50000000" },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setDealValue(p.val)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              dealValue === p.val
                ? "bg-[#141414] text-white"
                : "bg-white/85 text-[#141414]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2.5 text-xs">
        <div>
          <label className="mb-1 block font-semibold">
            Property Sale Value (₹)
          </label>
          <input
            type="number"
            min="0"
            value={dealValue}
            onChange={(e) => setDealValue(e.target.value)}
            className="w-full rounded-xl bg-white/90 px-3 py-2 font-semibold outline-none"
          />
          <span className="mt-0.5 block text-[11px] font-medium opacity-75">
            = {formatINR(dealNum)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block font-semibold">Commission (%)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={commissionPct}
              onChange={(e) => setCommissionPct(e.target.value)}
              className="w-full rounded-xl bg-white/90 px-3 py-2 font-semibold outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">
              Sub-Broker Split (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={subBrokerSplitPct}
              onChange={(e) => setSubBrokerSplitPct(e.target.value)}
              className="w-full rounded-xl bg-white/90 px-3 py-2 font-semibold outline-none"
            />
          </div>
        </div>
      </div>

      {/* Output Box */}
      <div className="mt-3 rounded-2xl bg-white/90 p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium opacity-75">
            Client Payable ({pctNum}%)
          </span>
          <span className="text-base font-bold">
            {formatINR(totalBrokerage, false)}
          </span>
        </div>
        <div className="mt-0.5 text-right text-[11px] font-semibold opacity-70">
          ({formatINR(totalBrokerage)})
        </div>

        {splitNum > 0 && (
          <div className="mt-2 space-y-1 border-t border-black/10 pt-2 text-[11px]">
            <div className="flex justify-between">
              <span>Sub-Broker ({splitNum}%)</span>
              <span className="font-semibold">
                {formatINR(subBrokerShare, false)}
              </span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Prime Dealz Net</span>
              <span>{formatINR(companyNetShare, false)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => {
            if (totalBrokerage <= 0) return;
            onRecordIncome(dealNum, pctNum, companyNetShare);
            setSavedToast(true);
            setTimeout(() => setSavedToast(false), 2500);
          }}
          className="flex-1 rounded-full bg-[#141414] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          {savedToast ? "✓ Added to Income" : "+ Record as Income"}
        </button>
        <a
          href={waQuoteUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Share Brokerage Quote on WhatsApp"
          className="inline-flex items-center justify-center rounded-full bg-white/90 px-3 py-2 text-xs font-semibold text-[#141414]"
        >
          <MessageCircle className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}

function TransactionFormModal({
  open,
  onClose,
  properties,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  properties: { code: string; title: string }[];
  onSave: (data: Omit<FinanceTransaction, "id" | "createdAt">) => void;
}) {
  const [type, setType] = useState<TransactionType>("Income");
  const [category, setCategory] = useState(INCOME_CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [paymentMode, setPaymentMode] =
    useState<FinanceTransaction["paymentMode"]>("Bank Transfer");
  const [linkedPropertyCode, setLinkedPropertyCode] = useState("");
  const [notes, setNotes] = useState("");

  React.useEffect(() => {
    if (open) {
      setType("Income");
      setCategory(INCOME_CATEGORIES[0]);
      setTitle("");
      setAmount("");
      setDate(new Date().toISOString().slice(0, 10));
      setPaymentMode("Bank Transfer");
      setLinkedPropertyCode("");
      setNotes("");
    }
  }, [open]);

  const categories = type === "Income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(
      nextType === "Income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      type,
      category,
      title,
      amount: Number(amount) || 0,
      date: date || new Date().toISOString().slice(0, 10),
      paymentMode,
      linkedPropertyCode: linkedPropertyCode || undefined,
      notes: notes || undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Finance Entry"
      subtitle="Record Prime Dealz company income or expense"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[var(--bg-surface-muted)] p-1">
          <button
            type="button"
            onClick={() => handleTypeChange("Income")}
            className={`rounded-xl py-2 text-xs font-bold transition-colors ${
              type === "Income"
                ? "bg-[#bcebd7] text-[#141414]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            + Income
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange("Expense")}
            className={`rounded-xl py-2 text-xs font-bold transition-colors ${
              type === "Expense"
                ? "bg-[#f6c8cc] text-[#141414]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            - Expense
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === "Income"
                  ? "e.g. Commission — Kakkanad Plot"
                  : "e.g. Meta Ads Campaign"
              }
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
            <span className="field-error">Title is required.</span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Amount (INR) *
            </label>
            <input
              required
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 50000"
              className="crm-input w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 outline-none"
            />
            <span className="field-error">Enter a valid amount.</span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Payment Mode
            </label>
            <select
              value={paymentMode}
              onChange={(e) =>
                setPaymentMode(
                  e.target.value as FinanceTransaction["paymentMode"]
                )
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">
              Linked Property (Optional)
            </label>
            <select
              value={linkedPropertyCode}
              onChange={(e) => setLinkedPropertyCode(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs outline-none"
            >
              <option value="">— General Company Entry —</option>
              {properties.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} — {p.title}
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
            className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-full bg-[#141414] px-5 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            Save Entry
          </button>
        </div>
      </form>
    </Modal>
  );
}
