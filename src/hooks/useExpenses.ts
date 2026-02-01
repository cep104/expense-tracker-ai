"use client";

import { useState, useEffect, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import { Expense, Category } from "@/lib/types";
import * as storage from "@/lib/storage";

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setExpenses(storage.getExpenses());
    setLoaded(true);
  }, []);

  const addExpense = useCallback(
    (data: { amount: number; category: Category; description: string; date: string }) => {
      const expense: Expense = {
        id: uuidv4(),
        ...data,
        createdAt: new Date().toISOString(),
      };
      const updated = storage.addExpense(expense);
      setExpenses(updated);
      return expense;
    },
    []
  );

  const updateExpense = useCallback(
    (expense: Expense) => {
      const updated = storage.updateExpense(expense);
      setExpenses(updated);
    },
    []
  );

  const deleteExpense = useCallback(
    (id: string) => {
      const updated = storage.deleteExpense(id);
      setExpenses(updated);
    },
    []
  );

  return { expenses, loaded, addExpense, updateExpense, deleteExpense };
}
