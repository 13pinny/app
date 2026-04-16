"use client"

import { useState, useMemo } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Receipt, TrendingDown } from "lucide-react"
import { ExpenseForm } from "./expense-form"
import { ExpensesTable } from "./expenses-table"
import type { Expense } from "@/lib/types"
import { EXPENSE_CATEGORIES } from "@/lib/types"

interface ExpensesPageProps {
  expenses: Expense[]
  onAddExpense: (expense: Omit<Expense, "id" | "createdAt">) => Promise<void>
  onEditExpense: (id: string, updates: Partial<Expense>) => Promise<void>
  onDeleteExpense: (id: string) => Promise<void>
}

export function ExpensesPage({
  expenses,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}: ExpensesPageProps) {
  const [formOpen, setFormOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  })

  const currentMonthExpenses = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number)
    return expenses.filter((e) => {
      const expenseDate = new Date(e.date)
      return expenseDate.getFullYear() === year && expenseDate.getMonth() + 1 === month
    })
  }, [expenses, selectedMonth])

  const allTimeTotal = useMemo(() => {
    return expenses.reduce((sum, e) => sum + e.amount, 0)
  }, [expenses])

  const monthlyStats = useMemo(() => {
    const totalExpenses = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0)
    
    const byCategory: Record<string, number> = {}
    currentMonthExpenses.forEach((e) => {
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount
    })

    const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0]

    return {
      totalExpenses,
      expenseCount: currentMonthExpenses.length,
      byCategory,
      topCategory: topCategory ? { name: topCategory[0], amount: topCategory[1] } : null,
    }
  }, [currentMonthExpenses])

  const handleSubmit = async (expense: Omit<Expense, "id" | "createdAt">) => {
    if (editingExpense) {
      await onEditExpense(editingExpense.id, expense)
      setEditingExpense(null)
    } else {
      await onAddExpense(expense)
    }
    setFormOpen(false)
  }

  const monthName = new Date(selectedMonth + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" })

  return (
    <div className="space-y-6">
      {/* Header with month selector */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold">Expenses</h2>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 border rounded-md"
          />
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <div className="text-sm text-muted-foreground">{monthName} Total</div>
          <div className="text-2xl font-bold text-red-600">${monthlyStats.totalExpenses.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {monthlyStats.expenseCount} expense{monthlyStats.expenseCount !== 1 ? "s" : ""}
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-sm text-muted-foreground">All-Time Total</div>
          <div className="text-2xl font-bold">${allTimeTotal.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {expenses.length} total expense{expenses.length !== 1 ? "s" : ""}
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-sm text-muted-foreground">Top Category</div>
          {monthlyStats.topCategory ? (
            <>
              <div className="text-lg font-bold">{monthlyStats.topCategory.name}</div>
              <div className="text-sm text-muted-foreground">${monthlyStats.topCategory.amount.toFixed(2)}</div>
            </>
          ) : (
            <div className="text-lg text-muted-foreground">No expenses</div>
          )}
        </Card>

        <Card className="p-4">
          <div className="text-sm text-muted-foreground">Avg per Expense</div>
          <div className="text-2xl font-bold">
            ${monthlyStats.expenseCount > 0 
              ? (monthlyStats.totalExpenses / monthlyStats.expenseCount).toFixed(2) 
              : "0.00"}
          </div>
        </Card>
      </div>

      {/* Category Breakdown */}
      {Object.keys(monthlyStats.byCategory).length > 0 && (
        <Card className="p-4">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Receipt className="h-4 w-4" />
            Category Breakdown - {monthName}
          </h3>
          <div className="grid gap-2 md:grid-cols-4">
            {EXPENSE_CATEGORIES.map((category) => {
              const amount = monthlyStats.byCategory[category] || 0
              if (amount === 0) return null
              const percentage = (amount / monthlyStats.totalExpenses) * 100
              return (
                <div key={category} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                  <span className="text-sm">{category}</span>
                  <div className="text-right">
                    <span className="font-medium">${amount.toFixed(2)}</span>
                    <span className="text-xs text-muted-foreground ml-1">({percentage.toFixed(0)}%)</span>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* Expenses Table */}
      <ExpensesTable
        expenses={currentMonthExpenses}
        onEdit={(expense) => {
          setEditingExpense(expense)
          setFormOpen(true)
        }}
        onDelete={onDeleteExpense}
      />

      {/* Expense Form Dialog */}
      <ExpenseForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingExpense(null)
        }}
        expense={editingExpense}
        onSubmit={handleSubmit}
        defaultMonth={selectedMonth}
      />
    </div>
  )
}
