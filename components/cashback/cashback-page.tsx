"use client"

import { useState, useMemo } from "react"
import { Card } from "@/components/ui/card"
import { CashBackForm } from "./cashback-form"
import { CashBackTable } from "./cashback-table"
import { DollarSign, TrendingUp } from "lucide-react"
import type { CashBack } from "@/lib/types"

interface CashBackPageProps {
  cashbacks: CashBack[]
  onAddCashBack: (cashback: Omit<CashBack, "id" | "createdAt">) => void
  onEditCashBack: (id: string, updates: Partial<CashBack>) => void
  onDeleteCashBack: (id: string) => void
}

export function CashBackPage({ cashbacks, onAddCashBack, onEditCashBack, onDeleteCashBack }: CashBackPageProps) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  })

  const monthCashBacks = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number)
    return cashbacks.filter((cb) => {
      const cbDate = new Date(cb.date)
      return cbDate.getFullYear() === year && cbDate.getMonth() + 1 === month
    })
  }, [cashbacks, selectedMonth])

  const totalCashBack = useMemo(() => {
    return monthCashBacks.reduce((sum, cb) => sum + cb.amount, 0)
  }, [monthCashBacks])

  const cashBackByCard = useMemo(() => {
    const savor = monthCashBacks.filter((cb) => cb.card === "Savor").reduce((sum, cb) => sum + cb.amount, 0)
    const spark = monthCashBacks.filter((cb) => cb.card === "Spark").reduce((sum, cb) => sum + cb.amount, 0)
    return { Savor: savor, Spark: spark }
  }, [monthCashBacks])

  const availableMonths = useMemo(() => {
    const months = new Set<string>()
    cashbacks.forEach((cb) => {
      const date = new Date(cb.date)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      months.add(monthKey)
    })
    const now = new Date()
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    months.add(currentMonth)
    return Array.from(months).sort().reverse()
  }, [cashbacks])

  const formatMonthLabel = (monthKey: string) => {
    const [year, month] = monthKey.split("-")
    const date = new Date(Number(year), Number(month) - 1)
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Cash Back Tracker</h2>
          <p className="text-sm text-muted-foreground">Track credit card cash back rewards</p>
        </div>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="px-3 py-2 border rounded-md bg-background"
        >
          {availableMonths.map((month) => (
            <option key={month} value={month}>
              {formatMonthLabel(month)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-full bg-green-500/10">
              <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Cash Back</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">${totalCashBack.toFixed(2)}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-full bg-blue-500/10">
              <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Savor Card</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">${cashBackByCard.Savor.toFixed(2)}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-full bg-purple-500/10">
              <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Spark Card</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                ${cashBackByCard.Spark.toFixed(2)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <CashBackForm onSubmit={onAddCashBack} selectedMonth={selectedMonth} />

      <CashBackTable cashbacks={monthCashBacks} onEdit={onEditCashBack} onDelete={onDeleteCashBack} />
    </div>
  )
}
