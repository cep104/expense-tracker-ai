"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import SummaryCards from "@/components/SummaryCards";
import SpendingChart from "@/components/SpendingChart";
import TopCategories from "@/components/TopCategories";
import ExpenseForm from "@/components/ExpenseForm";
import { useExpenses } from "@/hooks/useExpenses";

export default function Dashboard() {
  const { expenses, loaded, addExpense } = useExpenses();
  const [showForm, setShowForm] = useState(false);

  if (!loaded) {
    return (
      <>
        <Navbar />
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-48" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 rounded-xl" />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-80 bg-gray-200 rounded-xl" />
              <div className="h-80 bg-gray-200 rounded-xl" />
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
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-500 mt-1">
              Overview of your spending habits
            </p>
          </div>
          <div className="flex gap-2">
            {expenses.length > 0 && (
              <Link
                href="/export"
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
                </svg>
                Export Hub
              </Link>
            )}
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              {showForm ? "Close Form" : "+ Add Expense"}
            </button>
          </div>
        </div>

        {/* Quick Add Form */}
        {showForm && (
          <div className="mb-6">
            <ExpenseForm
              onSubmit={(data) => {
                addExpense(data);
              }}
            />
          </div>
        )}

        {/* Summary Cards */}
        <div className="mb-6">
          <SummaryCards expenses={expenses} />
        </div>

        {/* Charts */}
        <div className="mb-6">
          <SpendingChart expenses={expenses} />
        </div>

        {/* Top Categories */}
        <TopCategories expenses={expenses} />
      </main>
    </>
  );
}
