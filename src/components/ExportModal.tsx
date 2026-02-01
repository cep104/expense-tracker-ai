"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Expense, Category, CATEGORIES, CATEGORY_ICONS, CATEGORY_COLORS } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  ExportFormat,
  ExportOptions,
  getDefaultExportOptions,
  applyExportFilters,
  getExportSummary,
  executeExport,
} from "@/lib/exporters";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  expenses: Expense[];
}

type Step = "configure" | "preview" | "exporting" | "done";

const FORMAT_META: Record<ExportFormat, { label: string; desc: string; icon: string }> = {
  csv: { label: "CSV", desc: "Spreadsheet-compatible", icon: "table" },
  json: { label: "JSON", desc: "Structured data format", icon: "code" },
  pdf: { label: "PDF", desc: "Printable report", icon: "doc" },
};

export default function ExportModal({ open, onClose, expenses }: ExportModalProps) {
  const [options, setOptions] = useState<ExportOptions>(getDefaultExportOptions);
  const [step, setStep] = useState<Step>("configure");
  const backdropRef = useRef<HTMLDivElement>(null);

  // Reset state when modal opens
  useEffect(() => {
    if (open) {
      setOptions(getDefaultExportOptions());
      setStep("configure");
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  // Lock body scroll
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [open]);

  const filteredExpenses = useMemo(
    () => applyExportFilters(expenses, options),
    [expenses, options]
  );

  const summary = useMemo(
    () => getExportSummary(filteredExpenses),
    [filteredExpenses]
  );

  const toggleCategory = useCallback((cat: Category) => {
    setOptions((prev) => {
      const has = prev.categories.includes(cat);
      return {
        ...prev,
        categories: has
          ? prev.categories.filter((c) => c !== cat)
          : [...prev.categories, cat],
      };
    });
  }, []);

  const handleExport = useCallback(async () => {
    if (filteredExpenses.length === 0) return;
    setStep("exporting");
    try {
      await executeExport(filteredExpenses, options);
      setStep("done");
    } catch {
      setStep("preview");
    }
  }, [filteredExpenses, options]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        ref={backdropRef}
        className="absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-lg bg-white shadow-2xl flex flex-col animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Export Data</h2>
            <p className="text-sm text-gray-500">
              {step === "configure" && "Configure your export"}
              {step === "preview" && "Review before exporting"}
              {step === "exporting" && "Generating your file..."}
              {step === "done" && "Export complete"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {step === "configure" && (
            <ConfigureStep
              options={options}
              setOptions={setOptions}
              toggleCategory={toggleCategory}
              summary={summary}
              expenses={expenses}
            />
          )}

          {step === "preview" && (
            <PreviewStep
              expenses={filteredExpenses}
              summary={summary}
              format={options.format}
            />
          )}

          {step === "exporting" && <ExportingStep />}

          {step === "done" && <DoneStep format={options.format} summary={summary} />}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          {step === "configure" && (
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => setStep("preview")}
                disabled={filteredExpenses.length === 0}
                className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Preview ({summary.recordCount} records)
              </button>
            </div>
          )}

          {step === "preview" && (
            <div className="flex gap-3">
              <button
                onClick={() => setStep("configure")}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleExport}
                className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                Export as {FORMAT_META[options.format].label}
              </button>
            </div>
          )}

          {step === "done" && (
            <button
              onClick={onClose}
              className="w-full px-4 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Sub-components ---

function ConfigureStep({
  options,
  setOptions,
  toggleCategory,
  summary,
  expenses,
}: {
  options: ExportOptions;
  setOptions: React.Dispatch<React.SetStateAction<ExportOptions>>;
  toggleCategory: (cat: Category) => void;
  summary: ReturnType<typeof getExportSummary>;
  expenses: Expense[];
}) {
  // Compute date bounds from all expenses
  const dateBounds = useMemo(() => {
    if (expenses.length === 0) return { min: "", max: "" };
    const dates = expenses.map((e) => e.date).sort();
    return { min: dates[0], max: dates[dates.length - 1] };
  }, [expenses]);

  return (
    <>
      {/* Summary banner */}
      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-indigo-700">{summary.recordCount}</div>
            <div className="text-xs text-indigo-500 font-medium">Records</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-indigo-700">{formatCurrency(summary.totalAmount)}</div>
            <div className="text-xs text-indigo-500 font-medium">Total</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-indigo-700">{summary.categoryCount}</div>
            <div className="text-xs text-indigo-500 font-medium">Categories</div>
          </div>
        </div>
      </div>

      {/* Format selection */}
      <fieldset>
        <legend className="text-sm font-semibold text-gray-900 mb-3">Export Format</legend>
        <div className="grid grid-cols-3 gap-3">
          {(Object.keys(FORMAT_META) as ExportFormat[]).map((fmt) => {
            const meta = FORMAT_META[fmt];
            const selected = options.format === fmt;
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => setOptions((p) => ({ ...p, format: fmt }))}
                className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                  selected
                    ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600"
                    : "border-gray-200 hover:border-gray-300 bg-white"
                }`}
              >
                <FormatIcon type={meta.icon} className={selected ? "text-indigo-600" : "text-gray-400"} />
                <div className={`text-sm font-semibold mt-2 ${selected ? "text-indigo-700" : "text-gray-900"}`}>
                  {meta.label}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">{meta.desc}</div>
                {selected && (
                  <div className="absolute top-2 right-2 w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Date range */}
      <fieldset>
        <legend className="text-sm font-semibold text-gray-900 mb-3">Date Range</legend>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">From</label>
            <input
              type="date"
              value={options.dateFrom}
              min={dateBounds.min}
              max={options.dateTo || dateBounds.max}
              onChange={(e) => setOptions((p) => ({ ...p, dateFrom: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">To</label>
            <input
              type="date"
              value={options.dateTo}
              min={options.dateFrom || dateBounds.min}
              max={dateBounds.max}
              onChange={(e) => setOptions((p) => ({ ...p, dateTo: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>
        </div>
        {(options.dateFrom || options.dateTo) && (
          <button
            onClick={() => setOptions((p) => ({ ...p, dateFrom: "", dateTo: "" }))}
            className="text-xs text-indigo-600 hover:text-indigo-800 mt-2 font-medium"
          >
            Clear date filter
          </button>
        )}
      </fieldset>

      {/* Category filter */}
      <fieldset>
        <div className="flex items-center justify-between mb-3">
          <legend className="text-sm font-semibold text-gray-900">Categories</legend>
          <button
            onClick={() =>
              setOptions((p) => ({
                ...p,
                categories:
                  p.categories.length === CATEGORIES.length ? [] : [...CATEGORIES],
              }))
            }
            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
          >
            {options.categories.length === CATEGORIES.length ? "Deselect all" : "Select all"}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((cat) => {
            const active = options.categories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleCategory(cat)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all ${
                  active
                    ? "border-gray-300 bg-white text-gray-900"
                    : "border-gray-200 bg-gray-50 text-gray-400"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-sm flex-shrink-0"
                  style={{ background: active ? CATEGORY_COLORS[cat] : "#d1d5db" }}
                />
                <span>{CATEGORY_ICONS[cat]} {cat}</span>
                {active && (
                  <svg className="w-4 h-4 ml-auto text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Filename */}
      <fieldset>
        <legend className="text-sm font-semibold text-gray-900 mb-3">Filename</legend>
        <div className="flex">
          <input
            type="text"
            value={options.filename}
            onChange={(e) => setOptions((p) => ({ ...p, filename: e.target.value }))}
            placeholder="expenses-export"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-l-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
          <span className="inline-flex items-center px-3 py-2 border border-l-0 border-gray-300 bg-gray-50 rounded-r-lg text-sm text-gray-500">
            .{options.format}
          </span>
        </div>
      </fieldset>
    </>
  );
}

function PreviewStep({
  expenses,
  summary,
  format,
}: {
  expenses: Expense[];
  summary: ReturnType<typeof getExportSummary>;
  format: ExportFormat;
}) {
  const previewRows = expenses.slice(0, 50);
  const hasMore = expenses.length > 50;

  return (
    <>
      {/* Summary bar */}
      <div className="flex items-center justify-between bg-gray-50 rounded-xl p-4 border border-gray-200">
        <div>
          <span className="text-sm font-semibold text-gray-900">{summary.recordCount} records</span>
          <span className="text-sm text-gray-400 mx-2">&middot;</span>
          <span className="text-sm text-gray-600">{formatCurrency(summary.totalAmount)} total</span>
        </div>
        <span className="text-xs font-medium bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-full uppercase">
          {format}
        </span>
      </div>

      {/* Table */}
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Description</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {previewRows.map((e) => (
                <tr key={e.id} className="hover:bg-gray-50/50">
                  <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">{formatDate(e.date)}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: CATEGORY_COLORS[e.category] + "18",
                        color: CATEGORY_COLORS[e.category],
                      }}
                    >
                      {CATEGORY_ICONS[e.category]} {e.category}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-gray-900 max-w-[200px] truncate">{e.description}</td>
                  <td className="px-4 py-2.5 text-right font-medium text-gray-900 tabular-nums">{formatCurrency(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {hasMore && (
          <div className="px-4 py-3 text-center text-sm text-gray-500 bg-gray-50 border-t border-gray-200">
            Showing first 50 of {expenses.length} records
          </div>
        )}
      </div>
    </>
  );
}

function ExportingStep() {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="relative w-16 h-16 mb-6">
        <div className="absolute inset-0 rounded-full border-4 border-gray-200" />
        <div className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
      </div>
      <p className="text-sm font-semibold text-gray-900">Preparing your export...</p>
      <p className="text-xs text-gray-500 mt-1">Formatting and generating file</p>
    </div>
  );
}

function DoneStep({
  format,
  summary,
}: {
  format: ExportFormat;
  summary: ReturnType<typeof getExportSummary>;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
        <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-gray-900">Export Successful</p>
      <p className="text-xs text-gray-500 mt-1">
        {summary.recordCount} records exported as {FORMAT_META[format].label}
      </p>
      {format === "pdf" && (
        <p className="text-xs text-gray-400 mt-3">
          A new tab has opened with your report. Use your browser&apos;s print dialog to save as PDF.
        </p>
      )}
    </div>
  );
}

function FormatIcon({ type, className }: { type: string; className?: string }) {
  if (type === "table") {
    return (
      <svg className={`w-6 h-6 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0112 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25m-17.25 0h7.5c.621 0 1.125.504 1.125 1.125M3.375 8.25c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m17.25-3.75h-7.5c-.621 0-1.125.504-1.125 1.125m8.625-1.125c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125M12 10.875v-1.5m0 1.5c0 .621-.504 1.125-1.125 1.125M12 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125M12 12h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125M3.375 12H12m0 0v1.5c0 .621.504 1.125 1.125 1.125M12 12c0 .621-.504-1.125-1.125-1.125m1.125 2.625h7.5" />
      </svg>
    );
  }
  if (type === "code") {
    return (
      <svg className={`w-6 h-6 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
      </svg>
    );
  }
  return (
    <svg className={`w-6 h-6 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  );
}
