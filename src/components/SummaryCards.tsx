"use client";

import { Expense } from "@/lib/types";
import { formatCurrency, getTotalSpending, getMonthlySpending, getAverageExpense } from "@/lib/utils";

interface Props {
  expenses: Expense[];
}

export default function SummaryCards({ expenses }: Props) {
  const total = getTotalSpending(expenses);
  const monthly = getMonthlySpending(expenses);
  const average = getAverageExpense(expenses);
  const count = expenses.length;

  const cards = [
    {
      label: "Total Spending",
      value: formatCurrency(total),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: "indigo",
    },
    {
      label: "This Month",
      value: formatCurrency(monthly),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      color: "emerald",
    },
    {
      label: "Average Expense",
      value: formatCurrency(average),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      color: "amber",
    },
    {
      label: "Total Expenses",
      value: count.toString(),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
      color: "rose",
    },
  ];

  const colorMap: Record<string, { bg: string; icon: string; text: string }> = {
    indigo: { bg: "bg-indigo-50", icon: "text-indigo-600", text: "text-indigo-600" },
    emerald: { bg: "bg-emerald-50", icon: "text-emerald-600", text: "text-emerald-600" },
    amber: { bg: "bg-amber-50", icon: "text-amber-600", text: "text-amber-600" },
    rose: { bg: "bg-rose-50", icon: "text-rose-600", text: "text-rose-600" },
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const colors = colorMap[card.color];
        return (
          <div
            key={card.label}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5"
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${colors.bg} ${colors.icon}`}>
                {card.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide truncate">
                  {card.label}
                </p>
                <p className="text-lg sm:text-xl font-bold text-gray-900 mt-0.5 truncate">
                  {card.value}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
