"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Ticket } from "@/lib/types"
import { calculateProfit } from "@/lib/tickets"

interface EventStatsProps {
  tickets: Ticket[]
}

interface EventData {
  name: string
  totalTickets: number
  soldTickets: number
  listedTickets: number
  heldTickets: number
  totalCost: number
  totalRevenue: number
  profit: number
  profitPercent: number
  sellThroughRate: number
}

export function EventStats({ tickets }: EventStatsProps) {
  const [sortBy, setSortBy] = useState<"profit" | "sellThrough" | "name">("profit")
  const [expanded, setExpanded] = useState(true)

  // Group tickets by event
  const eventMap = tickets.reduce(
    (acc, ticket) => {
      const eventKey = ticket.eventName || "Unknown Event"
      if (!acc[eventKey]) {
        acc[eventKey] = []
      }
      acc[eventKey].push(ticket)
      return acc
    },
    {} as Record<string, Ticket[]>,
  )

  // Calculate stats per event
  const eventStats: EventData[] = Object.entries(eventMap).map(([name, eventTickets]) => {
    const totalTickets = eventTickets.reduce((sum, t) => sum + t.quantity, 0)
    const soldTickets = eventTickets.filter((t) => t.status === "sold").reduce((sum, t) => sum + t.quantity, 0)
    const listedTickets = eventTickets.filter((t) => t.status === "listed").reduce((sum, t) => sum + t.quantity, 0)
    const heldTickets = eventTickets.filter((t) => t.status === "held").reduce((sum, t) => sum + t.quantity, 0)

    const totalCost = eventTickets
      .filter((t) => t.status !== "cancelled")
      .reduce((sum, t) => sum + t.totalPurchaseCost, 0)

    const soldItems = eventTickets.filter((t) => t.status === "sold")
    const totalRevenue = soldItems.reduce((sum, t) => sum + (t.soldPrice || 0), 0)
    const profit = soldItems.reduce((sum, t) => sum + calculateProfit(t), 0)

    const profitPercent = totalCost > 0 ? (profit / totalCost) * 100 : 0
    const sellThroughRate = totalTickets > 0 ? (soldTickets / totalTickets) * 100 : 0

    return {
      name,
      totalTickets,
      soldTickets,
      listedTickets,
      heldTickets,
      totalCost,
      totalRevenue,
      profit,
      profitPercent,
      sellThroughRate,
    }
  })

  // Sort events
  const sortedEvents = [...eventStats].sort((a, b) => {
    switch (sortBy) {
      case "profit":
        return b.profit - a.profit
      case "sellThrough":
        return b.sellThroughRate - a.sellThroughRate
      case "name":
        return a.name.localeCompare(b.name)
      default:
        return 0
    }
  })

  // Summary stats
  const totalProfit = eventStats.reduce((sum, e) => sum + e.profit, 0)
  const profitableEvents = eventStats.filter((e) => e.profit > 0).length
  const lossEvents = eventStats.filter((e) => e.profit < 0).length
  const breakEvenEvents = eventStats.filter((e) => e.profit === 0 && e.soldTickets > 0).length

  const formatCurrency = (value: number) => {
    const prefix = value < 0 ? "-$" : "$"
    return prefix + Math.abs(value).toFixed(0)
  }

  if (tickets.length === 0) {
    return null
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-medium">Event Performance</CardTitle>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setExpanded(!expanded)}>
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex gap-2 text-xs">
              <Badge variant="outline" className="text-success border-success/30">
                {profitableEvents} profitable
              </Badge>
              <Badge variant="outline" className="text-destructive border-destructive/30">
                {lossEvents} loss
              </Badge>
              {breakEvenEvents > 0 && (
                <Badge variant="outline" className="text-muted-foreground">
                  {breakEvenEvents} break even
                </Badge>
              )}
            </div>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
              <SelectTrigger className="w-[130px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="profit">By Profit</SelectItem>
                <SelectItem value="sellThrough">By Sell %</SelectItem>
                <SelectItem value="name">By Name</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0">
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
            {sortedEvents.map((event) => (
              <div key={event.name} className="p-3 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm truncate" title={event.name}>
                      {event.name}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {event.soldTickets}/{event.totalTickets} tickets sold
                      {event.listedTickets > 0 && ` · ${event.listedTickets} listed`}
                      {event.heldTickets > 0 && ` · ${event.heldTickets} held`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 ml-2">
                    <div className="text-right">
                      <div
                        className={`font-bold text-sm flex items-center gap-1 ${
                          event.profit > 0
                            ? "text-success"
                            : event.profit < 0
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }`}
                      >
                        {event.profit > 0 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : event.profit < 0 ? (
                          <TrendingDown className="h-3 w-3" />
                        ) : (
                          <Minus className="h-3 w-3" />
                        )}
                        {formatCurrency(event.profit)}
                      </div>
                      {event.totalCost > 0 && (
                        <p
                          className={`text-xs ${
                            event.profitPercent > 0
                              ? "text-success"
                              : event.profitPercent < 0
                                ? "text-destructive"
                                : "text-muted-foreground"
                          }`}
                        >
                          {event.profitPercent > 0 ? "+" : ""}
                          {event.profitPercent.toFixed(1)}%
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sell-through progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Sell-through rate</span>
                    <span>{event.sellThroughRate.toFixed(0)}%</span>
                  </div>
                  <Progress
                    value={event.sellThroughRate}
                    className="h-2"
                    // Color based on sell-through rate
                    style={{
                      ["--progress-background" as string]:
                        event.sellThroughRate === 100
                          ? "hsl(var(--success))"
                          : event.sellThroughRate >= 50
                            ? "hsl(var(--chart-2))"
                            : "hsl(var(--warning))",
                    }}
                  />
                </div>

                {/* Cost/Revenue breakdown */}
                <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                  <span>Cost: {formatCurrency(event.totalCost)}</span>
                  {event.totalRevenue > 0 && <span>Revenue: {formatCurrency(event.totalRevenue)}</span>}
                </div>
              </div>
            ))}
          </div>

          {/* Total summary */}
          <div className="mt-4 pt-3 border-t border-border">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Total across {eventStats.length} events</span>
              <span
                className={`font-bold ${
                  totalProfit > 0 ? "text-success" : totalProfit < 0 ? "text-destructive" : "text-foreground"
                }`}
              >
                {formatCurrency(totalProfit)}
              </span>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  )
}
