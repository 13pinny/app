"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TrendingUp, TrendingDown, DollarSign, Package, ShoppingCart, AlertTriangle, CheckCircle } from "lucide-react"
import type { DashboardStats, TimePeriod } from "@/lib/types"

interface StatsCardsProps {
  stats: DashboardStats
  statsByPeriod?: {
    day: DashboardStats
    week: DashboardStats
    month: DashboardStats
    all: DashboardStats
  }
}

export function StatsCards({ stats, statsByPeriod }: StatsCardsProps) {
  const [period, setPeriod] = useState<TimePeriod>("all")

  const currentStats = statsByPeriod ? statsByPeriod[period] : stats

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  const totalTickets = currentStats.ticketCount
  const soldTickets = currentStats.soldCount
  const soldPercentage = totalTickets > 0 ? (soldTickets / totalTickets) * 100 : 0
  const allSold = soldTickets === totalTickets && totalTickets > 0

  const cards = [
    {
      title: "Total Qty",
      value: totalTickets,
      displayValue: totalTickets.toLocaleString(),
      subtitle: `${currentStats.heldCount} held · ${currentStats.listedCount} listed`,
      icon: Package,
      iconColor: "text-chart-2",
      isCurrency: false,
    },
    {
      title: "Qty Sold",
      value: soldTickets,
      displayValue: `${soldTickets} / ${totalTickets}`,
      subtitle: `${soldPercentage.toFixed(0)}% sold`,
      icon: CheckCircle,
      iconColor: allSold ? "text-success" : "text-destructive",
      valueColor: allSold ? "text-success" : soldTickets > 0 ? "text-warning" : "text-destructive",
      isCurrency: false,
    },
    {
      title: "Cash Invested",
      value: currentStats.totalCashInvested,
      displayValue: formatCurrency(currentStats.totalCashInvested),
      subtitle: "Total purchase costs",
      icon: DollarSign,
      iconColor: "text-chart-3",
      isCurrency: true,
    },
    {
      title: "Total Sales",
      value: currentStats.totalSales,
      displayValue: formatCurrency(currentStats.totalSales),
      subtitle: `From ${soldTickets} tickets sold`,
      icon: ShoppingCart,
      iconColor: "text-chart-5",
      isCurrency: true,
    },
    {
      title: "Net Profit",
      value: currentStats.netProfit,
      displayValue: formatCurrency(currentStats.netProfit),
      subtitle: currentStats.netProfit >= 0 ? "You're in the green!" : "Currently at a loss",
      icon: currentStats.netProfit >= 0 ? TrendingUp : TrendingDown,
      iconColor: currentStats.netProfit >= 0 ? "text-success" : "text-destructive",
      valueColor: currentStats.netProfit >= 0 ? "text-success" : "text-destructive",
      isCurrency: true,
    },
    {
      title: "Open Exposure",
      value: currentStats.openExposure,
      displayValue: formatCurrency(currentStats.openExposure),
      subtitle: "Unsold ticket value at risk",
      icon: AlertTriangle,
      iconColor: "text-warning",
      isCurrency: true,
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Select value={period} onValueChange={(v) => setPeriod(v as TimePeriod)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="day">Today</SelectItem>
            <SelectItem value="week">This Week</SelectItem>
            <SelectItem value="month">This Month</SelectItem>
            <SelectItem value="all">All Time</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map((card) => (
          <Card key={card.title} className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
              <card.icon className={`h-4 w-4 ${card.iconColor}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${card.valueColor || "text-foreground"}`}>{card.displayValue}</div>
              <p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
