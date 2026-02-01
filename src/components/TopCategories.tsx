"use client";

import { useMemo } from "react";
import { Expense, CATEGORY_COLORS, CATEGORY_ICONS } from "@/lib/types";
import { getCategorySummaries, formatCurrency } from "@/lib/utils";

interface Props {
  expenses: Expense[];
}

export default function TopCategories({ expenses }: Props) {
  const summaries = useMemo(() => getCategorySummaries(expenses), [expenses]);

  if (summaries.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Categories</h3>
        <p className="text-gray-400 text-sm text-center py-4">No expense data yet</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Categories</h3>
      <div className="space-y-3">
        {summaries.slice(0, 5).map((s) => (
          <div key={s.category}>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="text-sm">{CATEGORY_ICONS[s.category]}</span>
                <span className="text-sm font-medium text-gray-700">{s.category}</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-semibold text-gray-900">
                  {formatCurrency(s.total)}
                </span>
                <span className="text-xs text-gray-400 ml-1">
                  ({s.percentage.toFixed(0)}%)
                </span>
              </div>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div
                className="h-2 rounded-full transition-all duration-500"
                style={{
                  width: `${s.percentage}%`,
                  backgroundColor: CATEGORY_COLORS[s.category],
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
