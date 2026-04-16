"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
} from "recharts"
import type { Ticket } from "@/lib/types"
import { calculateProfit } from "@/lib/tickets"

interface ProfitChartsProps {
  tickets: Ticket[]
}

export function ProfitCharts({ tickets }: ProfitChartsProps) {
  // Profit by platform
  const profitByPlatform = tickets
    .filter((t) => t.status === "sold")
    .reduce(
      (acc, ticket) => {
        const platform = ticket.listingPlatform || "Unknown"
        const profit = calculateProfit(ticket)
        acc[platform] = (acc[platform] || 0) + profit
        return acc
      },
      {} as Record<string, number>,
    )

  const platformData = Object.entries(profitByPlatform)
    .map(([name, profit]) => ({ name, profit, fill: profit >= 0 ? "#4ade80" : "#f87171" }))
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 6)

  // Status distribution
  const statusCounts = tickets.reduce(
    (acc, ticket) => {
      acc[ticket.status] = (acc[ticket.status] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const statusData = [
    { name: "Held", value: statusCounts.held || 0, color: "#60a5fa" },
    { name: "Listed", value: statusCounts.listed || 0, color: "#fbbf24" },
    { name: "Sold", value: statusCounts.sold || 0, color: "#4ade80" },
    { name: "Cancelled", value: statusCounts.cancelled || 0, color: "#f87171" },
  ].filter((item) => item.value > 0)

  // Profit by credit card
  const profitByCard = tickets
    .filter((t) => t.status === "sold")
    .reduce(
      (acc, ticket) => {
        const card = ticket.creditCard || "Unknown"
        const profit = calculateProfit(ticket)
        acc[card] = (acc[card] || 0) + profit
        return acc
      },
      {} as Record<string, number>,
    )

  const cardData = Object.entries(profitByCard)
    .map(([name, profit]) => ({
      name: name.length > 15 ? name.slice(0, 15) + "..." : name,
      profit,
      fill: profit >= 0 ? "#60a5fa" : "#f87171",
    }))
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 5)

  if (tickets.length === 0) {
    return (
      <Card className="bg-card border-border">
        <CardContent className="flex items-center justify-center h-48 text-muted-foreground">
          Add tickets to see analytics
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Profit by Platform</CardTitle>
        </CardHeader>
        <CardContent>
          {platformData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={platformData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  width={80}
                />
                <ReferenceLine x={0} stroke="hsl(var(--border))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number) => [
                    `${value < 0 ? "-" : ""}$${Math.abs(value).toFixed(0)}`,
                    value >= 0 ? "Profit" : "Loss",
                  ]}
                />
                <Bar dataKey="profit" radius={[0, 4, 4, 0]}>
                  {platformData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-muted-foreground text-sm">
              No sold tickets yet
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Ticket Status</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-3 mt-2">
            {statusData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-muted-foreground">
                  {item.name}: {item.value}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Profit by Card</CardTitle>
        </CardHeader>
        <CardContent>
          {cardData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={cardData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  width={80}
                />
                <ReferenceLine x={0} stroke="hsl(var(--border))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number) => [
                    `${value < 0 ? "-" : ""}$${Math.abs(value).toFixed(0)}`,
                    value >= 0 ? "Profit" : "Loss",
                  ]}
                />
                <Bar dataKey="profit" radius={[0, 4, 4, 0]}>
                  {cardData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-muted-foreground text-sm">
              No sold tickets yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
