"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Ticket } from "@/lib/types"
import { getMarketForCountry } from "@/lib/types"
import { calculateProfit, formatCurrency } from "@/lib/tickets"

interface MarketBreakdownProps {
  tickets: Ticket[]
}

interface MarketStats {
  ticketCount: number
  totalCost: number
  totalRevenue: number
  profit: number
  soldCount: number
  listedCount: number
  heldCount: number
}

function getMarketStats(tickets: Ticket[]): MarketStats {
  const sold = tickets.filter((t) => t.status === "sold" || t.status === "partial")
  const listed = tickets.filter((t) => ["dt", "viagogo", "lysted"].includes(t.status))
  const held = tickets.filter((t) => t.status === "not_listed")

  return {
    ticketCount: tickets.length,
    totalCost: tickets.reduce((sum, t) => sum + t.totalPurchaseCost, 0),
    totalRevenue: sold.reduce((sum, t) => sum + (t.soldPrice || 0), 0),
    profit: sold.reduce((sum, t) => sum + calculateProfit(t), 0),
    soldCount: sold.length,
    listedCount: listed.length,
    heldCount: held.length,
  }
}

function MarketCard({ title, stats, currency }: { title: string; stats: MarketStats; currency: "USD" | "ILS" }) {
  const profitColor = stats.profit >= 0 ? "text-green-500" : "text-red-500"

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          {title}
          <Badge variant="outline" className="text-xs">
            {stats.ticketCount} tickets
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <div className="text-muted-foreground">Invested</div>
          <div className="font-medium text-right">{formatCurrency(stats.totalCost, currency)}</div>
          <div className="text-muted-foreground">Revenue</div>
          <div className="font-medium text-right">{formatCurrency(stats.totalRevenue, currency)}</div>
          <div className="text-muted-foreground">Profit</div>
          <div className={`font-medium text-right ${profitColor}`}>{formatCurrency(stats.profit, currency)}</div>
        </div>
        <div className="flex gap-2 pt-1">
          <Badge variant="secondary" className="text-xs">
            {stats.soldCount} sold
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {stats.listedCount} listed
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {stats.heldCount} held
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}

export function MarketBreakdown({ tickets }: MarketBreakdownProps) {
  const usTickets = tickets.filter((t) => getMarketForCountry(t.country) === "US")
  const ilTickets = tickets.filter((t) => getMarketForCountry(t.country) === "IL")

  const usStats = getMarketStats(usTickets)
  const ilStats = getMarketStats(ilTickets)

  if (usTickets.length === 0 && ilTickets.length === 0) return null

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <MarketCard title="US Market" stats={usStats} currency="USD" />
      <MarketCard title="IL Market" stats={ilStats} currency="ILS" />
    </div>
  )
}
