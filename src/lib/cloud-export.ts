import { format } from "date-fns";
import { Expense, CATEGORIES } from "./types";

// ── Types ──────────────────────────────────────────────────────

export interface ExportTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  filterFn: (expenses: Expense[]) => Expense[];
  formatFn: (expenses: Expense[]) => { content: string; mimeType: string; ext: string };
}

export interface ExportHistoryEntry {
  id: string;
  templateName: string;
  destination: string;
  recordCount: number;
  totalAmount: number;
  timestamp: string;
  status: "completed" | "failed" | "pending";
  fileSize: string;
}

export interface CloudIntegration {
  id: string;
  name: string;
  icon: string;
  color: string;
  connected: boolean;
  description: string;
}

export interface ExportSchedule {
  id: string;
  templateId: string;
  frequency: "daily" | "weekly" | "monthly";
  destination: string;
  enabled: boolean;
  nextRun: string;
  lastRun: string | null;
}

// ── Constants ──────────────────────────────────────────────────

export const CLOUD_INTEGRATIONS: CloudIntegration[] = [
  { id: "google-sheets", name: "Google Sheets", icon: "sheets", color: "#0F9D58", connected: false, description: "Sync expenses to a live spreadsheet" },
  { id: "google-drive", name: "Google Drive", icon: "drive", color: "#4285F4", connected: false, description: "Auto-backup reports to Drive" },
  { id: "dropbox", name: "Dropbox", icon: "dropbox", color: "#0061FF", connected: false, description: "Save exports to your Dropbox" },
  { id: "onedrive", name: "OneDrive", icon: "onedrive", color: "#0078D4", connected: false, description: "Sync with Microsoft OneDrive" },
  { id: "notion", name: "Notion", icon: "notion", color: "#000000", connected: false, description: "Push data to Notion databases" },
  { id: "slack", name: "Slack", icon: "slack", color: "#4A154B", connected: false, description: "Post summaries to a channel" },
];

// ── Template Definitions ───────────────────────────────────────

function buildCSV(expenses: Expense[]): { content: string; mimeType: string; ext: string } {
  const headers = ["Date", "Category", "Description", "Amount"];
  const rows = expenses
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => [e.date, e.category, `"${e.description.replace(/"/g, '""')}"`, e.amount.toFixed(2)]);
  return {
    content: [headers.join(","), ...rows.map((r) => r.join(","))].join("\n"),
    mimeType: "text/csv;charset=utf-8;",
    ext: "csv",
  };
}

function buildJSON(expenses: Expense[]): { content: string; mimeType: string; ext: string } {
  return {
    content: JSON.stringify({
      exportedAt: new Date().toISOString(),
      recordCount: expenses.length,
      total: expenses.reduce((s, e) => s + e.amount, 0),
      expenses: expenses.sort((a, b) => a.date.localeCompare(b.date)).map((e) => ({
        date: e.date,
        category: e.category,
        description: e.description,
        amount: e.amount,
      })),
    }, null, 2),
    mimeType: "application/json;charset=utf-8;",
    ext: "json",
  };
}

function buildMonthlySummaryCSV(expenses: Expense[]): { content: string; mimeType: string; ext: string } {
  const months: Record<string, Record<string, number>> = {};
  for (const e of expenses) {
    const m = e.date.substring(0, 7);
    if (!months[m]) months[m] = {};
    months[m][e.category] = (months[m][e.category] || 0) + e.amount;
  }
  const cats = CATEGORIES.filter((c) => expenses.some((e) => e.category === c));
  const headers = ["Month", ...cats, "Total"];
  const rows = Object.entries(months)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, catTotals]) => {
      const vals = cats.map((c) => (catTotals[c] || 0).toFixed(2));
      const total = Object.values(catTotals).reduce((s, v) => s + v, 0);
      return [month, ...vals, total.toFixed(2)];
    });
  return {
    content: [headers.join(","), ...rows.map((r) => r.join(","))].join("\n"),
    mimeType: "text/csv;charset=utf-8;",
    ext: "csv",
  };
}

function buildCategoryAnalysisJSON(expenses: Expense[]): { content: string; mimeType: string; ext: string } {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const cats: Record<string, { total: number; count: number; items: { date: string; description: string; amount: number }[] }> = {};
  for (const e of expenses) {
    if (!cats[e.category]) cats[e.category] = { total: 0, count: 0, items: [] };
    cats[e.category].total += e.amount;
    cats[e.category].count++;
    cats[e.category].items.push({ date: e.date, description: e.description, amount: e.amount });
  }
  const analysis = Object.entries(cats)
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([category, data]) => ({
      category,
      total: data.total,
      count: data.count,
      percentage: total > 0 ? ((data.total / total) * 100).toFixed(1) + "%" : "0%",
      averagePerTransaction: data.count > 0 ? data.total / data.count : 0,
      items: data.items.sort((a, b) => b.amount - a.amount),
    }));
  return {
    content: JSON.stringify({ exportedAt: new Date().toISOString(), grandTotal: total, categories: analysis }, null, 2),
    mimeType: "application/json;charset=utf-8;",
    ext: "json",
  };
}

function currentMonthFilter(expenses: Expense[]): Expense[] {
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return expenses.filter((e) => e.date.startsWith(ym));
}

function currentYearFilter(expenses: Expense[]): Expense[] {
  const year = String(new Date().getFullYear());
  return expenses.filter((e) => e.date.startsWith(year));
}

export const EXPORT_TEMPLATES: ExportTemplate[] = [
  {
    id: "full-csv",
    name: "Full Data Export",
    description: "All expenses as a CSV spreadsheet",
    icon: "table",
    color: "#3b82f6",
    filterFn: (e) => e,
    formatFn: buildCSV,
  },
  {
    id: "full-json",
    name: "Developer Export",
    description: "Complete JSON with metadata",
    icon: "code",
    color: "#8b5cf6",
    filterFn: (e) => e,
    formatFn: buildJSON,
  },
  {
    id: "tax-report",
    name: "Tax Report",
    description: "Current year expenses for tax filing",
    icon: "tax",
    color: "#059669",
    filterFn: currentYearFilter,
    formatFn: buildCSV,
  },
  {
    id: "monthly-summary",
    name: "Monthly Summary",
    description: "Spending breakdown by month and category",
    icon: "calendar",
    color: "#f59e0b",
    filterFn: (e) => e,
    formatFn: buildMonthlySummaryCSV,
  },
  {
    id: "category-analysis",
    name: "Category Analysis",
    description: "Deep dive into spending by category",
    icon: "chart",
    color: "#ec4899",
    filterFn: (e) => e,
    formatFn: buildCategoryAnalysisJSON,
  },
  {
    id: "this-month",
    name: "This Month",
    description: "Current month snapshot as CSV",
    icon: "clock",
    color: "#06b6d4",
    filterFn: currentMonthFilter,
    formatFn: buildCSV,
  },
];

// ── Export History (localStorage) ──────────────────────────────

const HISTORY_KEY = "expense-tracker-export-history";
const INTEGRATIONS_KEY = "expense-tracker-integrations";
const SCHEDULES_KEY = "expense-tracker-schedules";

export function getExportHistory(): ExportHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveExportHistory(history: ExportHistoryEntry[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export function addExportHistoryEntry(entry: Omit<ExportHistoryEntry, "id" | "timestamp">): ExportHistoryEntry {
  const full: ExportHistoryEntry = {
    ...entry,
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    timestamp: new Date().toISOString(),
  };
  const history = [full, ...getExportHistory()].slice(0, 50);
  saveExportHistory(history);
  return full;
}

export function clearExportHistory(): void {
  saveExportHistory([]);
}

// ── Integration State ──────────────────────────────────────────

export function getIntegrationStates(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(INTEGRATIONS_KEY) || "{}");
  } catch {
    return {};
  }
}

export function toggleIntegration(id: string): Record<string, boolean> {
  const states = getIntegrationStates();
  states[id] = !states[id];
  if (typeof window !== "undefined") {
    localStorage.setItem(INTEGRATIONS_KEY, JSON.stringify(states));
  }
  return states;
}

// ── Schedules ──────────────────────────────────────────────────

export function getSchedules(): ExportSchedule[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(SCHEDULES_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveSchedule(schedule: ExportSchedule): ExportSchedule[] {
  const schedules = getSchedules().filter((s) => s.id !== schedule.id);
  schedules.push(schedule);
  if (typeof window !== "undefined") {
    localStorage.setItem(SCHEDULES_KEY, JSON.stringify(schedules));
  }
  return schedules;
}

export function deleteSchedule(id: string): ExportSchedule[] {
  const schedules = getSchedules().filter((s) => s.id !== id);
  if (typeof window !== "undefined") {
    localStorage.setItem(SCHEDULES_KEY, JSON.stringify(schedules));
  }
  return schedules;
}

// ── Export Execution ───────────────────────────────────────────

export async function executeTemplateExport(
  template: ExportTemplate,
  expenses: Expense[],
  destination: string
): Promise<ExportHistoryEntry> {
  const filtered = template.filterFn(expenses);
  const { content, mimeType, ext } = template.formatFn(filtered);

  // Simulate network latency
  await new Promise((r) => setTimeout(r, 600 + Math.random() * 800));

  const filename = `${template.id}-${format(new Date(), "yyyy-MM-dd")}.${ext}`;
  const sizeKB = (new Blob([content]).size / 1024).toFixed(1);

  // Download if destination is local
  if (destination === "download") {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  return addExportHistoryEntry({
    templateName: template.name,
    destination,
    recordCount: filtered.length,
    totalAmount: filtered.reduce((s, e) => s + e.amount, 0),
    status: "completed",
    fileSize: `${sizeKB} KB`,
  });
}

// ── Share Link Generation ──────────────────────────────────────

export function generateSharePayload(expenses: Expense[]): string {
  const data = {
    v: 1,
    ts: Date.now(),
    n: expenses.length,
    t: expenses.reduce((s, e) => s + e.amount, 0).toFixed(2),
    d: expenses.slice(0, 100).map((e) => [e.date, e.category.charAt(0), e.amount, e.description.slice(0, 30)]),
  };
  return btoa(JSON.stringify(data));
}
