import { format, parseISO, startOfMonth, endOfMonth } from "date-fns";
import { Expense, Category, CategorySummary, MonthlySummary, CATEGORIES } from "./types";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return format(parseISO(dateStr), "MMM d, yyyy");
}

export function getTotalSpending(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

export function getMonthlySpending(expenses: Expense[]): number {
  const now = new Date();
  const monthStart = startOfMonth(now).toISOString().split("T")[0];
  const monthEnd = endOfMonth(now).toISOString().split("T")[0];
  return expenses
    .filter((e) => e.date >= monthStart && e.date <= monthEnd)
    .reduce((sum, e) => sum + e.amount, 0);
}

export function getCategorySummaries(expenses: Expense[]): CategorySummary[] {
  const total = getTotalSpending(expenses);
  if (total === 0) return [];

  return CATEGORIES.map((category) => {
    const categoryExpenses = expenses.filter((e) => e.category === category);
    const categoryTotal = categoryExpenses.reduce((sum, e) => sum + e.amount, 0);
    return {
      category,
      total: categoryTotal,
      count: categoryExpenses.length,
      percentage: total > 0 ? (categoryTotal / total) * 100 : 0,
    };
  })
    .filter((s) => s.total > 0)
    .sort((a, b) => b.total - a.total);
}

export function getMonthlySummaries(expenses: Expense[]): MonthlySummary[] {
  const months: Record<string, number> = {};
  for (const expense of expenses) {
    const month = expense.date.substring(0, 7); // YYYY-MM
    months[month] = (months[month] || 0) + expense.amount;
  }
  return Object.entries(months)
    .map(([month, total]) => ({
      month: format(parseISO(month + "-01"), "MMM yyyy"),
      total,
    }))
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-6);
}

export function getAverageExpense(expenses: Expense[]): number {
  if (expenses.length === 0) return 0;
  return getTotalSpending(expenses) / expenses.length;
}

export function filterExpenses(
  expenses: Expense[],
  filters: {
    search?: string;
    category?: Category | "All";
    dateFrom?: string;
    dateTo?: string;
  }
): Expense[] {
  return expenses.filter((e) => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (
        !e.description.toLowerCase().includes(q) &&
        !e.category.toLowerCase().includes(q)
      )
        return false;
    }
    if (filters.category && filters.category !== "All" && e.category !== filters.category)
      return false;
    if (filters.dateFrom && e.date < filters.dateFrom) return false;
    if (filters.dateTo && e.date > filters.dateTo) return false;
    return true;
  });
}

export function exportToCSV(expenses: Expense[]): string {
  const headers = ["Date", "Category", "Description", "Amount"];
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    `"${e.description.replace(/"/g, '""')}"`,
    e.amount.toFixed(2),
  ]);
  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

export function downloadCSV(expenses: Expense[]): void {
  const csv = exportToCSV(expenses);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `expenses-${format(new Date(), "yyyy-MM-dd")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
