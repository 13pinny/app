"use client"

import type React from "react"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Plus } from "lucide-react"
import type { CashBack } from "@/lib/types"

interface CashBackFormProps {
  onSubmit: (cashback: Omit<CashBack, "id" | "createdAt">) => void
  selectedMonth: string
}

export function CashBackForm({ onSubmit, selectedMonth }: CashBackFormProps) {
  const [card, setCard] = useState<"Savor" | "Spark">("Savor")
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState(() => {
    const now = new Date()
    return now.toISOString().split("T")[0]
  })
  const [notes, setNotes] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || Number.parseFloat(amount) <= 0) return

    onSubmit({
      card,
      amount: Number.parseFloat(amount),
      date,
      notes: notes.trim() || undefined,
    })

    setAmount("")
    setNotes("")
    setDate(new Date().toISOString().split("T")[0])
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Add Cash Back Entry</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="card">Credit Card</Label>
            <Select value={card} onValueChange={(v) => setCard(v as "Savor" | "Spark")}>
              <SelectTrigger id="card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Savor">Savor</SelectItem>
                <SelectItem value="Spark">Spark</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount ($)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="notes">Notes (Optional)</Label>
          <Textarea
            id="notes"
            placeholder="Add any notes about this cash back..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
          />
        </div>

        <Button type="submit" className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          Add Cash Back
        </Button>
      </form>
    </Card>
  )
}
