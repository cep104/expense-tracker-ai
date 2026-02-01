import { format } from "date-fns";
import { Expense, Category, CATEGORIES, CATEGORY_ICONS } from "./types";
import { formatCurrency } from "./utils";

export type ExportFormat = "csv" | "json" | "pdf";

export interface ExportOptions {
  format: ExportFormat;
  filename: string;
  dateFrom: string;
  dateTo: string;
  categories: Category[];
}

export function getDefaultExportOptions(): ExportOptions {
  return {
    format: "csv",
    filename: `expenses-${format(new Date(), "yyyy-MM-dd")}`,
    dateFrom: "",
    dateTo: "",
    categories: [...CATEGORIES],
  };
}

export function applyExportFilters(
  expenses: Expense[],
  options: ExportOptions
): Expense[] {
  return expenses.filter((e) => {
    if (options.categories.length > 0 && !options.categories.includes(e.category))
      return false;
    if (options.dateFrom && e.date < options.dateFrom) return false;
    if (options.dateTo && e.date > options.dateTo) return false;
    return true;
  });
}

export function getExportSummary(expenses: Expense[]) {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const categories = new Set(expenses.map((e) => e.category));
  const dates = expenses.map((e) => e.date).sort();
  return {
    recordCount: expenses.length,
    totalAmount: total,
    categoryCount: categories.size,
    dateRange:
      dates.length > 0
        ? { from: dates[0], to: dates[dates.length - 1] }
        : null,
  };
}

// --- CSV ---
function generateCSV(expenses: Expense[]): string {
  const headers = ["Date", "Category", "Description", "Amount"];
  const rows = expenses
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => [
      e.date,
      e.category,
      `"${e.description.replace(/"/g, '""')}"`,
      e.amount.toFixed(2),
    ]);
  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

// --- JSON ---
function generateJSON(expenses: Expense[]): string {
  const data = {
    exportedAt: new Date().toISOString(),
    recordCount: expenses.length,
    totalAmount: expenses.reduce((s, e) => s + e.amount, 0),
    expenses: expenses
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => ({
        date: e.date,
        category: e.category,
        description: e.description,
        amount: e.amount,
      })),
  };
  return JSON.stringify(data, null, 2);
}

// --- PDF (HTML-based print) ---
function generatePDFHtml(expenses: Expense[]): string {
  const sorted = [...expenses].sort((a, b) => a.date.localeCompare(b.date));
  const total = sorted.reduce((s, e) => s + e.amount, 0);

  const categoryTotals: Record<string, number> = {};
  for (const e of sorted) {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
  }

  const rows = sorted
    .map(
      (e) => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${e.date}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${CATEGORY_ICONS[e.category]} ${e.category}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${e.description}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;font-variant-numeric:tabular-nums;">${formatCurrency(e.amount)}</td>
    </tr>`
    )
    .join("");

  const summaryRows = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .map(
      ([cat, amt]) => `
    <tr>
      <td style="padding:6px 12px;">${CATEGORY_ICONS[cat as Category]} ${cat}</td>
      <td style="padding:6px 12px;text-align:right;font-variant-numeric:tabular-nums;">${formatCurrency(amt)}</td>
      <td style="padding:6px 12px;text-align:right;color:#6b7280;">${((amt / total) * 100).toFixed(1)}%</td>
    </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
  <title>Expense Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1f2937; padding: 40px; max-width: 900px; margin: 0 auto; }
    h1 { font-size: 24px; margin-bottom: 4px; }
    .subtitle { color: #6b7280; font-size: 14px; margin-bottom: 32px; }
    .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 32px; }
    .summary-card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; }
    .summary-card .label { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; }
    .summary-card .value { font-size: 20px; font-weight: 600; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { padding: 10px 12px; text-align: left; background: #f9fafb; border-bottom: 2px solid #e5e7eb; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; }
    th:last-child { text-align: right; }
    .total-row td { font-weight: 700; border-top: 2px solid #1f2937; padding: 10px 12px; }
    h2 { font-size: 18px; margin: 32px 0 12px; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <h1>Expense Report</h1>
  <p class="subtitle">Generated on ${format(new Date(), "MMMM d, yyyy 'at' h:mm a")}</p>

  <div class="summary-grid">
    <div class="summary-card">
      <div class="label">Total Records</div>
      <div class="value">${sorted.length}</div>
    </div>
    <div class="summary-card">
      <div class="label">Total Amount</div>
      <div class="value">${formatCurrency(total)}</div>
    </div>
    <div class="summary-card">
      <div class="label">Categories</div>
      <div class="value">${Object.keys(categoryTotals).length}</div>
    </div>
  </div>

  <h2>Category Breakdown</h2>
  <table style="margin-bottom:32px;">
    <thead><tr><th>Category</th><th style="text-align:right;">Amount</th><th style="text-align:right;">Share</th></tr></thead>
    <tbody>${summaryRows}</tbody>
  </table>

  <h2>All Expenses</h2>
  <table>
    <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th></tr></thead>
    <tbody>
      ${rows}
      <tr class="total-row">
        <td colspan="3">Total</td>
        <td style="text-align:right;font-variant-numeric:tabular-nums;">${formatCurrency(total)}</td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;
}

// --- Download orchestrator ---
export async function executeExport(
  expenses: Expense[],
  options: ExportOptions
): Promise<void> {
  // Simulate processing time for UX feedback
  await new Promise((resolve) => setTimeout(resolve, 800));

  const filename = options.filename.trim() || `expenses-${format(new Date(), "yyyy-MM-dd")}`;

  switch (options.format) {
    case "csv": {
      const csv = generateCSV(expenses);
      downloadBlob(csv, `${filename}.csv`, "text/csv;charset=utf-8;");
      break;
    }
    case "json": {
      const json = generateJSON(expenses);
      downloadBlob(json, `${filename}.json`, "application/json;charset=utf-8;");
      break;
    }
    case "pdf": {
      const html = generatePDFHtml(expenses);
      const win = window.open("", "_blank");
      if (win) {
        win.document.write(html);
        win.document.close();
        // Auto-trigger print dialog after a short delay
        setTimeout(() => win.print(), 400);
      }
      break;
    }
  }
}

function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
