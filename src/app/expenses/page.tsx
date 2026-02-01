"use client";

import { useState, useCallback } from "react";
import Navbar from "@/components/Navbar";
import ExpenseForm from "@/components/ExpenseForm";
import ExpenseList from "@/components/ExpenseList";
import { useExpenses } from "@/hooks/useExpenses";
import { downloadCSV } from "@/lib/utils";
import { Expense } from "@/lib/types";

export default function ExpensesPage() {
  const { expenses, loaded, addExpense, updateExpense, deleteExpense } = useExpenses();
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const handleSubmit = useCallback(
    (data: { amount: number; category: Expense["category"]; description: string; date: string }) => {
      if (editingExpense) {
        updateExpense({ ...editingExpense, ...data });
        setEditingExpense(null);
      } else {
        addExpense(data);
      }
    },
    [editingExpense, addExpense, updateExpense]
  );

  if (!loaded) {
    return (
      <>
        <Navbar />
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-48" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="h-96 bg-gray-200 rounded-xl" />
              <div className="lg:col-span-2 h-96 bg-gray-200 rounded-xl" />
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
            <p className="text-sm text-gray-500 mt-1">
              Add, edit, and manage your expenses
            </p>
          </div>
          {expenses.length > 0 && (
            <button
              onClick={() => downloadCSV(expenses)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              Export CSV
            </button>
          )}
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form */}
          <div>
            <ExpenseForm
              onSubmit={handleSubmit}
              editingExpense={editingExpense}
              onCancelEdit={() => setEditingExpense(null)}
            />
          </div>

          {/* List */}
          <div className="lg:col-span-2">
            <ExpenseList
              expenses={expenses}
              onEdit={setEditingExpense}
              onDelete={deleteExpense}
            />
          </div>
        </div>
      </main>
    </>
  );
}
