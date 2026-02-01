"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Navbar from "@/components/Navbar";
import { useExpenses } from "@/hooks/useExpenses";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Expense } from "@/lib/types";
import {
  EXPORT_TEMPLATES,
  CLOUD_INTEGRATIONS,
  ExportTemplate,
  ExportHistoryEntry,
  ExportSchedule,
  CloudIntegration,
  getExportHistory,
  clearExportHistory,
  getIntegrationStates,
  toggleIntegration,
  getSchedules,
  saveSchedule,
  deleteSchedule,
  executeTemplateExport,
  generateSharePayload,
} from "@/lib/cloud-export";

type ActivePanel = null | "email" | "share" | "schedule";

export default function ExportPage() {
  const { expenses, loaded } = useExpenses();
  const [history, setHistory] = useState<ExportHistoryEntry[]>([]);
  const [integrationStates, setIntegrationStates] = useState<Record<string, boolean>>({});
  const [schedules, setSchedules] = useState<ExportSchedule[]>([]);
  const [exporting, setExporting] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Load persisted state
  useEffect(() => {
    setHistory(getExportHistory());
    setIntegrationStates(getIntegrationStates());
    setSchedules(getSchedules());
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  const handleExport = useCallback(
    async (template: ExportTemplate, destination: string) => {
      if (expenses.length === 0) return;
      setExporting(template.id);
      try {
        const entry = await executeTemplateExport(template, expenses, destination);
        setHistory((h) => [entry, ...h]);
        showToast(`${template.name} exported successfully`);
      } catch {
        showToast("Export failed. Please try again.");
      } finally {
        setExporting(null);
      }
    },
    [expenses, showToast]
  );

  const handleToggleIntegration = useCallback((id: string) => {
    const updated = toggleIntegration(id);
    setIntegrationStates({ ...updated });
  }, []);

  const handleClearHistory = useCallback(() => {
    clearExportHistory();
    setHistory([]);
    showToast("Export history cleared");
  }, [showToast]);

  if (!loaded) {
    return (
      <>
        <Navbar />
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-64" />
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-40 bg-gray-200 rounded-xl" />
              ))}
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Export Hub</h1>
            <p className="text-sm text-gray-500 mt-1">
              Export, share, and sync your expense data everywhere
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActivePanel(activePanel === "share" ? null : "share")}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-2"
            >
              <ShareIcon className="w-4 h-4" />
              Share
            </button>
            <button
              onClick={() => setActivePanel(activePanel === "email" ? null : "email")}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors inline-flex items-center gap-2"
            >
              <EmailIcon className="w-4 h-4" />
              Email Report
            </button>
          </div>
        </div>

        {/* Slide-down panels */}
        {activePanel === "email" && (
          <EmailPanel onClose={() => setActivePanel(null)} onSend={() => { setActivePanel(null); showToast("Report sent to your email"); }} />
        )}
        {activePanel === "share" && (
          <SharePanel expenses={expenses} onClose={() => setActivePanel(null)} onCopy={() => showToast("Link copied to clipboard")} />
        )}

        {/* Quick stats bar */}
        {expenses.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatPill label="Records" value={String(expenses.length)} />
            <StatPill label="Total" value={formatCurrency(expenses.reduce((s, e) => s + e.amount, 0))} />
            <StatPill label="Exports" value={String(history.length)} />
            <StatPill label="Connected" value={String(Object.values(integrationStates).filter(Boolean).length)} />
          </div>
        )}

        {/* ── Export Templates ──────────────────────────────── */}
        <section>
          <SectionHeader title="Export Templates" subtitle="One-click exports for common use cases" />
          {expenses.length === 0 ? (
            <EmptyState message="Add some expenses to start exporting" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {EXPORT_TEMPLATES.map((template) => {
                const filtered = template.filterFn(expenses);
                const isExporting = exporting === template.id;
                return (
                  <div
                    key={template.id}
                    className="group relative bg-white rounded-xl border border-gray-200 p-5 hover:border-gray-300 hover:shadow-md transition-all"
                  >
                    {/* Color accent */}
                    <div
                      className="absolute top-0 left-0 right-0 h-1 rounded-t-xl"
                      style={{ background: template.color }}
                    />
                    <div className="flex items-start justify-between mb-3">
                      <TemplateIcon type={template.icon} color={template.color} />
                      <span className="text-xs font-medium text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">
                        {filtered.length} records
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900">{template.name}</h3>
                    <p className="text-xs text-gray-500 mt-1 mb-4">{template.description}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleExport(template, "download")}
                        disabled={isExporting || filtered.length === 0}
                        className="flex-1 px-3 py-2 bg-gray-900 text-white rounded-lg text-xs font-medium hover:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
                      >
                        {isExporting ? (
                          <Spinner />
                        ) : (
                          <DownloadIcon className="w-3.5 h-3.5" />
                        )}
                        {isExporting ? "Exporting..." : "Download"}
                      </button>
                      <button
                        onClick={() => handleExport(template, "cloud")}
                        disabled={isExporting || filtered.length === 0}
                        className="px-3 py-2 border border-gray-200 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        title="Save to cloud"
                      >
                        <CloudIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ── Cloud Integrations ────────────────────────────── */}
        <section>
          <SectionHeader title="Integrations" subtitle="Connect your favorite tools for automatic syncing" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CLOUD_INTEGRATIONS.map((integration) => {
              const connected = !!integrationStates[integration.id];
              return (
                <div
                  key={integration.id}
                  className={`bg-white rounded-xl border p-4 transition-all ${
                    connected ? "border-emerald-200 ring-1 ring-emerald-100" : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <IntegrationLogo integration={integration} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-gray-900 truncate">{integration.name}</h3>
                        {connected && (
                          <span className="flex-shrink-0 w-2 h-2 bg-emerald-400 rounded-full" title="Connected" />
                        )}
                      </div>
                      <p className="text-xs text-gray-500 truncate">{integration.description}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggleIntegration(integration.id)}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      connected
                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {connected ? "Connected" : "Connect"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Scheduled Exports ─────────────────────────────── */}
        <section>
          <SectionHeader title="Scheduled Exports" subtitle="Set up recurring automatic exports" />
          <ScheduleManager
            schedules={schedules}
            onSave={(s) => { setSchedules(saveSchedule(s)); showToast("Schedule saved"); }}
            onDelete={(id) => { setSchedules(deleteSchedule(id)); showToast("Schedule removed"); }}
          />
        </section>

        {/* ── Export History ────────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <SectionHeader title="Export History" subtitle="Track all your previous exports" />
            {history.length > 0 && (
              <button
                onClick={handleClearHistory}
                className="text-xs text-gray-400 hover:text-gray-600 font-medium"
              >
                Clear history
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <EmptyState message="No exports yet. Use a template above to get started." />
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Template</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Destination</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Records</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Size</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {history.slice(0, 20).map((entry) => (
                      <tr key={entry.id} className="hover:bg-gray-50/50">
                        <td className="px-4 py-3 font-medium text-gray-900">{entry.templateName}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                            {entry.destination === "download" ? (
                              <><DownloadIcon className="w-3 h-3" /> Local</>
                            ) : (
                              <><CloudIcon className="w-3 h-3" /> Cloud</>
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600 tabular-nums">{entry.recordCount}</td>
                        <td className="px-4 py-3 text-right text-gray-600 tabular-nums">{formatCurrency(entry.totalAmount)}</td>
                        <td className="px-4 py-3 text-right text-gray-400 text-xs">{entry.fileSize}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={entry.status} />
                        </td>
                        <td className="px-4 py-3 text-right text-gray-400 text-xs whitespace-nowrap">
                          {formatTimestamp(entry.timestamp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 cloud-toast">
          <div className="bg-gray-900 text-white text-sm font-medium px-5 py-3 rounded-xl shadow-lg flex items-center gap-2">
            <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            {toast}
          </div>
        </div>
      )}
    </>
  );
}

// ── Sub-components ─────────────────────────────────────────────

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="text-sm text-gray-500">{subtitle}</p>
    </div>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 text-center">
      <div className="text-lg font-bold text-gray-900">{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="bg-white rounded-xl border border-dashed border-gray-300 px-6 py-12 text-center">
      <CloudIcon className="w-8 h-8 text-gray-300 mx-auto mb-3" />
      <p className="text-sm text-gray-400">{message}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: ExportHistoryEntry["status"] }) {
  const styles = {
    completed: "bg-emerald-50 text-emerald-700",
    failed: "bg-red-50 text-red-700",
    pending: "bg-amber-50 text-amber-700",
  };
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${styles[status]}`}>
      {status}
    </span>
  );
}

function formatTimestamp(ts: string): string {
  const d = new Date(ts);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return formatDate(d.toISOString().split("T")[0]);
}

// ── Email Panel ────────────────────────────────────────────────

function EmailPanel({ onClose, onSend }: { onClose: () => void; onSend: () => void }) {
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Expense Report");
  const [template, setTemplate] = useState("full-csv");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!email) return;
    setSending(true);
    await new Promise((r) => setTimeout(r, 1200));
    setSending(false);
    onSend();
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 cloud-panel-enter">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900">Email Report</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <XIcon className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Recipient Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Template</label>
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-white"
          >
            {EXPORT_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex justify-end mt-4">
        <button
          onClick={handleSend}
          disabled={!email || sending}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-40 inline-flex items-center gap-2"
        >
          {sending ? <Spinner /> : <EmailIcon className="w-4 h-4" />}
          {sending ? "Sending..." : "Send Report"}
        </button>
      </div>
    </div>
  );
}

// ── Share Panel ────────────────────────────────────────────────

function SharePanel({ expenses, onClose, onCopy }: { expenses: Expense[]; onClose: () => void; onCopy: () => void }) {
  const sharePayload = useMemo(() => generateSharePayload(expenses), [expenses]);
  const shareLink = `${typeof window !== "undefined" ? window.location.origin : ""}/shared?data=${sharePayload.slice(0, 60)}...`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareLink).then(onCopy);
  };

  // Simple QR-like visual (decorative representation)
  const qrDots = useMemo(() => {
    const dots: boolean[][] = [];
    for (let r = 0; r < 9; r++) {
      dots[r] = [];
      for (let c = 0; c < 9; c++) {
        // Corner markers
        if ((r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3)) {
          dots[r][c] = true;
        } else {
          dots[r][c] = Math.random() > 0.45;
        }
      }
    }
    return dots;
  }, []);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 cloud-panel-enter">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900">Share Data</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <XIcon className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-6">
        <div>
          <label className="block text-xs text-gray-500 mb-2">Shareable Link</label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareLink}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 text-gray-600 font-mono text-xs"
            />
            <button
              onClick={handleCopy}
              className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors"
            >
              Copy
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Anyone with this link can view a read-only summary of your expense data.
            Link contains {expenses.length} records ({formatCurrency(expenses.reduce((s, e) => s + e.amount, 0))} total).
          </p>
          <div className="flex gap-3 mt-4">
            <SocialShareButton name="Twitter" color="#1DA1F2" />
            <SocialShareButton name="LinkedIn" color="#0A66C2" />
            <SocialShareButton name="WhatsApp" color="#25D366" />
          </div>
        </div>
        <div className="flex flex-col items-center">
          <label className="block text-xs text-gray-500 mb-2">QR Code</label>
          <div className="w-28 h-28 bg-white border border-gray-200 rounded-lg p-2 grid grid-cols-9 grid-rows-9 gap-px">
            {qrDots.map((row, r) =>
              row.map((filled, c) => (
                <div
                  key={`${r}-${c}`}
                  className={`rounded-[1px] ${filled ? "bg-gray-900" : "bg-white"}`}
                />
              ))
            )}
          </div>
          <p className="text-[10px] text-gray-400 mt-1">Scan to view</p>
        </div>
      </div>
    </div>
  );
}

function SocialShareButton({ name, color }: { name: string; color: string }) {
  return (
    <button
      className="px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-opacity hover:opacity-80"
      style={{ background: color }}
    >
      {name}
    </button>
  );
}

// ── Schedule Manager ───────────────────────────────────────────

function ScheduleManager({
  schedules,
  onSave,
  onDelete,
}: {
  schedules: ExportSchedule[];
  onSave: (s: ExportSchedule) => void;
  onDelete: (id: string) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [newFreq, setNewFreq] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [newTemplate, setNewTemplate] = useState(EXPORT_TEMPLATES[0].id);
  const [newDest, setNewDest] = useState("email");

  const handleAdd = () => {
    const nextRun = new Date();
    if (newFreq === "daily") nextRun.setDate(nextRun.getDate() + 1);
    else if (newFreq === "weekly") nextRun.setDate(nextRun.getDate() + 7);
    else nextRun.setMonth(nextRun.getMonth() + 1);

    onSave({
      id: Date.now().toString(36),
      templateId: newTemplate,
      frequency: newFreq,
      destination: newDest,
      enabled: true,
      nextRun: nextRun.toISOString(),
      lastRun: null,
    });
    setShowAdd(false);
  };

  return (
    <div className="space-y-3">
      {schedules.length === 0 && !showAdd && (
        <EmptyState message="No scheduled exports. Set up automatic backups below." />
      )}
      {schedules.map((s) => {
        const template = EXPORT_TEMPLATES.find((t) => t.id === s.templateId);
        return (
          <div key={s.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: (template?.color || "#6b7280") + "18" }}>
              <ClockIcon className="w-5 h-5" style={{ color: template?.color || "#6b7280" }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900">{template?.name || "Unknown"}</div>
              <div className="text-xs text-gray-500">
                {s.frequency.charAt(0).toUpperCase() + s.frequency.slice(1)} &middot; {s.destination} &middot; Next: {new Date(s.nextRun).toLocaleDateString()}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onSave({ ...s, enabled: !s.enabled })}
                className={`relative w-9 h-5 rounded-full transition-colors ${s.enabled ? "bg-emerald-500" : "bg-gray-300"}`}
              >
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${s.enabled ? "left-[18px]" : "left-0.5"}`} />
              </button>
              <button onClick={() => onDelete(s.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                <XIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
      {showAdd ? (
        <div className="bg-white rounded-xl border border-indigo-200 p-4 cloud-panel-enter">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Template</label>
              <select
                value={newTemplate}
                onChange={(e) => setNewTemplate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {EXPORT_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Frequency</label>
              <select
                value={newFreq}
                onChange={(e) => setNewFreq(e.target.value as "daily" | "weekly" | "monthly")}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Destination</label>
              <select
                value={newDest}
                onChange={(e) => setNewDest(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="email">Email</option>
                <option value="Google Drive">Google Drive</option>
                <option value="Dropbox">Dropbox</option>
                <option value="OneDrive">OneDrive</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowAdd(false)} className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800">Cancel</button>
            <button onClick={handleAdd} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
              Create Schedule
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowAdd(true)}
          className="w-full py-3 border border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-gray-400 hover:text-gray-700 transition-colors"
        >
          + Add Scheduled Export
        </button>
      )}
    </div>
  );
}

// ── Icons ──────────────────────────────────────────────────────

function TemplateIcon({ type, color }: { type: string; color: string }) {
  const bg = color + "14";
  const cls = "w-9 h-9 rounded-lg flex items-center justify-center";
  const iconCls = "w-5 h-5";
  const style = { color };

  return (
    <div className={cls} style={{ background: bg }}>
      {type === "table" && (
        <svg className={iconCls} style={style} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0112 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25m-17.25 0h7.5c.621 0 1.125.504 1.125 1.125M3.375 8.25c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m17.25-3.75h-7.5c-.621 0-1.125.504-1.125 1.125m8.625-1.125c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125M12 10.875v-1.5m0 1.5c0 .621-.504 1.125-1.125 1.125M12 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125M12 12h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125M3.375 12H12m0 0v1.5c0 .621.504 1.125 1.125 1.125" />
        </svg>
      )}
      {type === "code" && (
        <svg className={iconCls} style={style} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
        </svg>
      )}
      {type === "tax" && (
        <svg className={iconCls} style={style} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0c1.1.128 1.907 1.077 1.907 2.185zM9.75 9h.008v.008H9.75V9zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 4.5h.008v.008h-.008V13.5zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
        </svg>
      )}
      {type === "calendar" && (
        <svg className={iconCls} style={style} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
      )}
      {type === "chart" && (
        <svg className={iconCls} style={style} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      )}
      {type === "clock" && (
        <svg className={iconCls} style={style} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )}
    </div>
  );
}

function IntegrationLogo({ integration }: { integration: CloudIntegration }) {
  return (
    <div
      className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xs font-bold"
      style={{ background: integration.color }}
    >
      {integration.name.charAt(0)}
    </div>
  );
}

function Spinner() {
  return <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />;
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  );
}

function CloudIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
    </svg>
  );
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
    </svg>
  );
}

function EmailIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function ClockIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
