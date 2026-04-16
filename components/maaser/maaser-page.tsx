"use client"

import { useState, useMemo } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, TrendingUp } from "lucide-react"
import { MaaserDonationForm } from "./maaser-donation-form"
import { MaaserTable } from "./maaser-table"
import type { MaaserDonation } from "@/lib/types"

interface MaaserPageProps {
  donations: MaaserDonation[]
  monthlyProfit: number
  onAddDonation: (donation: Omit<MaaserDonation, "id" | "createdAt">) => void
  onEditDonation: (id: string, updates: Partial<MaaserDonation>) => void
  onDeleteDonation: (id: string) => void
}

export function MaaserPage({
  donations,
  monthlyProfit,
  onAddDonation,
  onEditDonation,
  onDeleteDonation,
}: MaaserPageProps) {
  const [formOpen, setFormOpen] = useState(false)
  const [editingDonation, setEditingDonation] = useState<MaaserDonation | null>(null)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  })

  const currentMonthDonations = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number)
    return donations.filter((d) => {
      const donationDate = new Date(d.date)
      return donationDate.getFullYear() === year && donationDate.getMonth() + 1 === month
    })
  }, [donations, selectedMonth])

  const monthlyStats = useMemo(() => {
    const totalDonated = currentMonthDonations.reduce((sum, d) => sum + d.amount, 0)
    const taxDeductible = currentMonthDonations.filter((d) => d.taxDeductible).reduce((sum, d) => sum + d.amount, 0)
    const requiredMaaser = monthlyProfit * 0.1
    const remaining = Math.max(0, requiredMaaser - totalDonated)

    return {
      totalDonated,
      taxDeductible,
      requiredMaaser,
      remaining,
      donationCount: currentMonthDonations.length,
    }
  }, [currentMonthDonations, monthlyProfit])

  const handleSubmit = (donation: Omit<MaaserDonation, "id" | "createdAt">) => {
    if (editingDonation) {
      onEditDonation(editingDonation.id, donation)
      setEditingDonation(null)
    } else {
      onAddDonation(donation)
    }
    setFormOpen(false)
  }

  const monthName = new Date(selectedMonth + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" })

  return (
    <div className="space-y-6">
      {/* Header with month selector */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold">Maaser Contributions</h2>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 border rounded-md"
          />
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Donation
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <div className="text-sm text-muted-foreground">Monthly Profit</div>
          <div className="text-2xl font-bold">${monthlyProfit.toFixed(2)}</div>
        </Card>

        <Card className="p-4">
          <div className="text-sm text-muted-foreground">Required Maaser (10%)</div>
          <div className="text-2xl font-bold text-orange-600">${monthlyStats.requiredMaaser.toFixed(2)}</div>
        </Card>

        <Card className="p-4">
          <div className="text-sm text-muted-foreground">Total Donated</div>
          <div className="text-2xl font-bold text-green-600">${monthlyStats.totalDonated.toFixed(2)}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {monthlyStats.donationCount} donation{monthlyStats.donationCount !== 1 ? "s" : ""}
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-sm text-muted-foreground">Remaining</div>
          <div className={`text-2xl font-bold ${monthlyStats.remaining > 0 ? "text-red-600" : "text-green-600"}`}>
            ${monthlyStats.remaining.toFixed(2)}
          </div>
          {monthlyStats.remaining === 0 && monthlyStats.requiredMaaser > 0 && (
            <div className="text-xs text-green-600 mt-1 flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              Complete
            </div>
          )}
        </Card>
      </div>

      {/* Tax Deductible Summary */}
      {monthlyStats.taxDeductible > 0 && (
        <Card className="p-4 bg-blue-50 dark:bg-blue-950">
          <div className="text-sm font-medium">Tax Deductible Donations</div>
          <div className="text-xl font-bold text-blue-600 dark:text-blue-400">
            ${monthlyStats.taxDeductible.toFixed(2)}
          </div>
        </Card>
      )}

      {/* Donations Table */}
      <MaaserTable
        donations={currentMonthDonations}
        onEdit={(donation) => {
          setEditingDonation(donation)
          setFormOpen(true)
        }}
        onDelete={onDeleteDonation}
      />

      {/* Donation Form Dialog */}
      <MaaserDonationForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingDonation(null)
        }}
        donation={editingDonation}
        onSubmit={handleSubmit}
        defaultMonth={selectedMonth}
      />
    </div>
  )
}
