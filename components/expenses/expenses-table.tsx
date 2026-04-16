"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Pencil, Trash2 } from "lucide-react"
import type { Expense } from "@/lib/types"

interface ExpensesTableProps {
  expenses: Expense[]
  onEdit: (expense: Expense) => void
  onDelete: (id: string) => void
}

export function ExpensesTable({ expenses, onEdit, onDelete }: ExpensesTableProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  if (expenses.length === 0) {
    return (
      <Card className="p-8 text-center text-muted-foreground">
        <p>No expenses recorded for this month.</p>
        <p className="text-sm mt-1">Click "Add Expense" to get started.</p>
      </Card>
    )
  }

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Vendor</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {expenses.map((expense) => (
            <TableRow key={expense.id}>
              <TableCell className="font-medium">{formatDate(expense.date)}</TableCell>
              <TableCell>
                <span className="px-2 py-1 bg-muted rounded text-sm">{expense.category}</span>
              </TableCell>
              <TableCell>
                <div>{expense.description}</div>
                {expense.notes && (
                  <div className="text-xs text-muted-foreground mt-1">{expense.notes}</div>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">{expense.vendor || "-"}</TableCell>
              <TableCell className="text-right font-medium text-red-600">
                ${expense.amount.toFixed(2)}
              </TableCell>
              <TableCell>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => onEdit(expense)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete(expense.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
