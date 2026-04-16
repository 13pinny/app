"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, Calendar } from "lucide-react"
import type { Ticket } from "@/lib/types"

interface MonthlyProfitProps {
  tickets: Ticket[]
}

interface MonthData {
  month: string
  monthYear: string
  profit: number
  sales: number
  ticketsSold: number
  showsCount: number
}

export function MonthlyProfit({ tickets }: MonthlyProfitProps) {
  const monthlyData = useMemo(() => {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth() // 0 = January, 1 = February, etc.

    const months: MonthData[] = []

    for (let i = 0; i < 3; i++) {
      const targetMonth = currentMonth + i
      const targetYear = currentYear + Math.floor(targetMonth / 12)
      const adjustedMonth = targetMonth % 12

      const monthStart = new Date(Date.UTC(targetYear, adjustedMonth, 1, 0, 0, 0, 0))
      const monthEnd = new Date(Date.UTC(targetYear, adjustedMonth + 1, 0, 23, 59, 59, 999))

      const monthName = monthStart.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" })
      const monthYear = monthStart.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })

      let totalRevenue = 0
      let totalCost = 0
      let ticketsSold = 0
      const uniqueEvents = new Set<string>()

      // Helper function to parse dates in various formats
      const parseDate = (dateStr: string): Date | null => {
        if (!dateStr) return null
        
        // Try YYYY-MM-DD format (ISO)
        const isoMatch = dateStr.match(/(\d{4})-(\d{2})-(\d{2})/)
        if (isoMatch) {
          return new Date(Date.UTC(
            Number.parseInt(isoMatch[1]),
            Number.parseInt(isoMatch[2]) - 1,
            Number.parseInt(isoMatch[3])
          ))
        }
        
        // Try MM/DD/YYYY format
        const usMatch = dateStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
        if (usMatch) {
          return new Date(Date.UTC(
            Number.parseInt(usMatch[3]),
            Number.parseInt(usMatch[1]) - 1,
            Number.parseInt(usMatch[2])
          ))
        }
        
        // Try MM/DD/YY format
        const shortMatch = dateStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{2})/)
        if (shortMatch) {
          return new Date(Date.UTC(
            2000 + Number.parseInt(shortMatch[3]),
            Number.parseInt(shortMatch[1]) - 1,
            Number.parseInt(shortMatch[2])
          ))
        }
        
        // Try parsing as Date object
        const parsed = new Date(dateStr)
        if (!isNaN(parsed.getTime())) {
          return new Date(Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()))
        }
        
        return null
      }

      console.log("[v0] Checking month:", monthName, "Range:", monthStart.toISOString(), "to", monthEnd.toISOString())
      
      tickets.forEach((ticket) => {
        // Parse the EVENT date to check if this event falls in the target month
        const eventDate = parseDate(ticket.eventDate)
        if (!eventDate) {
          console.log("[v0] Could not parse event date:", ticket.eventName, ticket.eventDate)
          return
        }

        // Check if event is in this month
        if (eventDate < monthStart || eventDate > monthEnd) return

        console.log("[v0] Event in month:", ticket.eventName, "Date:", ticket.eventDate, "Status:", ticket.status, "SoldCount:", ticket.soldCount, "SoldPrice:", ticket.soldPrice)

        // Event is in this month - now calculate profit from any sales
        const soldQty = ticket.soldCount || 0
        if (soldQty === 0 && ticket.status !== "sold" && ticket.status !== "partial") {
          console.log("[v0] Skipping - not sold:", ticket.eventName)
          return
        }

        // Calculate revenue from sales array if available
        let revenue = 0
        if (ticket.sales && ticket.sales.length > 0) {
          ticket.sales.forEach((sale) => {
            revenue += sale.salePrice || 0
          })
          console.log("[v0] Revenue from sales array:", revenue)
        } else if (ticket.soldPrice > 0) {
          // Use legacy soldPrice field
          revenue = ticket.soldPrice
          console.log("[v0] Revenue from soldPrice:", revenue)
        }

        if (revenue === 0 && soldQty === 0) {
          console.log("[v0] Skipping - no revenue and no sold qty:", ticket.eventName)
          return
        }

        // Calculate cost for sold tickets
        const actualSoldQty = soldQty > 0 ? soldQty : ticket.quantity
        const costPerTicket = ticket.quantity > 0 ? ticket.totalPurchaseCost / ticket.quantity : 0
        const cost = costPerTicket * actualSoldQty

        console.log("[v0] ADDING:", ticket.eventName, "Revenue:", revenue, "Cost:", cost, "Profit:", revenue - cost, "Qty:", actualSoldQty)

        totalRevenue += revenue
        totalCost += cost
        ticketsSold += actualSoldQty
        uniqueEvents.add(ticket.eventName)
      })
      
      console.log("[v0]", monthName, "TOTALS - Revenue:", totalRevenue, "Cost:", totalCost, "Profit:", totalRevenue - totalCost)

      const profit = totalRevenue - totalCost

      months.push({
        month: monthName,
        monthYear,
        profit,
        sales: totalRevenue,
        ticketsSold,
        showsCount: uniqueEvents.size,
      })
    }

    return months
  }, [tickets])

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Calendar className="h-5 w-5 text-chart-4" />
        <h3 className="text-lg font-semibold">Monthly Profit Tracker</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {monthlyData.map((data) => (
          <Card key={data.monthYear} className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium flex items-center justify-between">
                <span>{data.month}</span>
                {data.profit !== 0 &&
                  (data.profit >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-success" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-destructive" />
                  ))}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="text-xs text-muted-foreground mb-1">Profit</div>
                <div className={`text-2xl font-bold ${data.profit >= 0 ? "text-success" : "text-destructive"}`}>
                  {formatCurrency(data.profit)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t">
                <div>
                  <div className="text-xs text-muted-foreground">Sales</div>
                  <div className="text-sm font-semibold">{formatCurrency(data.sales)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Tickets</div>
                  <div className="text-sm font-semibold">{data.ticketsSold}</div>
                </div>
              </div>

              <div className="pt-1">
                <div className="text-xs text-muted-foreground">
                  {data.showsCount} {data.showsCount === 1 ? "show" : "shows"}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
