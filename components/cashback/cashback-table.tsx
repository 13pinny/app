"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Pencil, Trash2, Check, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { CashBack } from "@/lib/types"

interface CashBackTableProps {
  cashbacks: CashBack[]
  onEdit: (id: string, updates: Partial<CashBack>) => void
  onDelete: (id: string) => void
}

export function CashBackTable({ cashbacks, onEdit, onDelete }: CashBackTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editData, setEditData] = useState<Partial<CashBack>>({})

  const startEdit = (cashback: CashBack) => {
    setEditingId(cashback.id)
    setEditData({
      card: cashback.card,
      amount: cashback.amount,
      date: cashback.date,
      notes: cashback.notes,
    })
  }

  const saveEdit = () => {
    if (editingId) {
      onEdit(editingId, editData)
      setEditingId(null)
      setEditData({})
    }
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditData({})
  }

  if (cashbacks.length === 0) {
    return (
      <Card className="p-8">
        <div className="text-center text-muted-foreground">
          <p>No cash back entries for this month.</p>
          <p className="text-sm mt-1">Add your first entry above.</p>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Card</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead>Notes</TableHead>
            <TableHead className="w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cashbacks
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .map((cashback) => (
              <TableRow key={cashback.id}>
                {editingId === cashback.id ? (
                  <>
                    <TableCell>
                      <Input
                        type="date"
                        value={editData.date || ""}
                        onChange={(e) => setEditData({ ...editData, date: e.target.value })}
                        className="w-[140px]"
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        value={editData.card}
                        onValueChange={(v) => setEditData({ ...editData, card: v as "Savor" | "Spark" })}
                      >
                        <SelectTrigger className="w-[100px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Savor">Savor</SelectItem>
                          <SelectItem value="Spark">Spark</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        value={editData.amount || ""}
                        onChange={(e) => setEditData({ ...editData, amount: Number.parseFloat(e.target.value) })}
                        className="w-[100px] text-right"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={editData.notes || ""}
                        onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
                        placeholder="Notes..."
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={saveEdit}>
                          <Check className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={cancelEdit}>
                          <X className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell>{new Date(cashback.date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <span
                        className={
                          cashback.card === "Savor"
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-purple-600 dark:text-purple-400"
                        }
                      >
                        {cashback.card}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-medium text-green-600 dark:text-green-400">
                      ${cashback.amount.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{cashback.notes || "-"}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => startEdit(cashback)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDelete(cashback.id)}>
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </Card>
  )
}
