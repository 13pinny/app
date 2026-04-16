"use client"

import React from "react"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TrendingUp, TrendingDown, DollarSign, Ticket, Search, Download, ChevronDown, ChevronUp } from "lucide-react"
import type { Ticket as TicketType } from "@/lib/types"

interface MasterPageProps {
  tickets: TicketType[]
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount)
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "-"
  try {
    const date = new Date(dateStr)
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  } catch {
    return dateStr
  }
}

const MONTHS = [
  { value: "all", label: "All Months" },
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
]

export function MasterPage({ tickets }: MasterPageProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [profitFilter, setProfitFilter] = useState<string>("all")
  const [monthFilter, setMonthFilter] = useState<string>("all")
  const [secondaryFilter, setSecondaryFilter] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("eventDate")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  // Calculate profit for each ticket
  const ticketsWithProfit = useMemo(() => {
    return tickets.map((ticket) => {
      const soldQty = ticket.soldCount || 0
      const costPerTicket = ticket.quantity > 0 ? ticket.totalPurchaseCost / ticket.quantity : 0
      const costForSold = costPerTicket * soldQty

      let revenue = 0
      if (ticket.sales && ticket.sales.length > 0) {
        ticket.sales.forEach((sale) => {
          revenue += sale.salePrice || 0
        })
      } else if (ticket.soldPrice > 0) {
        revenue = ticket.soldPrice
      }

      const profit = revenue - costForSold
      const roi = costForSold > 0 ? (profit / costForSold) * 100 : 0
      const remainingQty = ticket.quantity - soldQty
      const remainingExposure = costPerTicket * remainingQty

      return {
        ...ticket,
        soldQty,
        costPerTicket,
        costForSold,
        revenue,
        profit,
        roi,
        remainingQty,
        remainingExposure,
      }
    })
  }, [tickets])

  // Filter and sort tickets
  const filteredTickets = useMemo(() => {
    let result = ticketsWithProfit.filter((ticket) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const searchFields = [ticket.eventName, ticket.venue, ticket.city, ticket.section, ticket.row]
        if (!searchFields.some((f) => f?.toLowerCase().includes(query))) {
          return false
        }
      }

      // Status filter
      if (statusFilter !== "all") {
        if (statusFilter === "sold" && ticket.status !== "sold") return false
        if (statusFilter === "partial" && ticket.status !== "partial") return false
        if (statusFilter === "unsold" && (ticket.status === "sold" || ticket.soldQty > 0)) return false
        if (statusFilter === "listed" && ticket.status !== "listed") return false
        if (statusFilter === "held" && ticket.status !== "held") return false
      }

      // Profit filter
      if (profitFilter !== "all") {
        if (profitFilter === "profit" && ticket.profit <= 0) return false
        if (profitFilter === "loss" && ticket.profit >= 0) return false
        if (profitFilter === "break-even" && Math.abs(ticket.profit) > 1) return false
      }

      // Month filter - filter by event date month
      if (monthFilter !== "all") {
        try {
          const eventDate = new Date(ticket.eventDate)
          const eventMonth = String(eventDate.getMonth() + 1).padStart(2, "0")
          if (eventMonth !== monthFilter) return false
        } catch {
          return false
        }
      }

      // Secondary purchase filter
      if (secondaryFilter !== "all") {
        if (secondaryFilter === "secondary" && !ticket.isSecondaryPurchase) return false
        if (secondaryFilter === "primary" && ticket.isSecondaryPurchase) return false
      }

      return true
    })

    // Sort
    result.sort((a, b) => {
      let comparison = 0
      switch (sortBy) {
        case "eventDate":
          comparison = new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime()
          break
        case "eventName":
          comparison = a.eventName.localeCompare(b.eventName)
          break
        case "profit":
          comparison = a.profit - b.profit
          break
        case "revenue":
          comparison = a.revenue - b.revenue
          break
        case "cost":
          comparison = a.totalPurchaseCost - b.totalPurchaseCost
          break
        case "roi":
          comparison = a.roi - b.roi
          break
        default:
          comparison = 0
      }
      return sortDir === "asc" ? comparison : -comparison
    })

    return result
  }, [ticketsWithProfit, searchQuery, statusFilter, profitFilter, monthFilter, secondaryFilter, sortBy, sortDir])

  // Calculate totals
  const totals = useMemo(() => {
    const totalCost = filteredTickets.reduce((sum, t) => sum + t.totalPurchaseCost, 0)
    const totalRevenue = filteredTickets.reduce((sum, t) => sum + t.revenue, 0)
    const totalProfit = filteredTickets.reduce((sum, t) => sum + t.profit, 0)
    const totalTickets = filteredTickets.reduce((sum, t) => sum + t.quantity, 0)
    const totalSold = filteredTickets.reduce((sum, t) => sum + t.soldQty, 0)
    const totalExposure = filteredTickets.reduce((sum, t) => sum + t.remainingExposure, 0)
    const avgROI = totalCost > 0 ? (totalProfit / totalCost) * 100 : 0

    return { totalCost, totalRevenue, totalProfit, totalTickets, totalSold, totalExposure, avgROI }
  }, [filteredTickets])

  const toggleSort = (column: string) => {
    if (sortBy === column) {
      setSortDir(sortDir === "asc" ? "desc" : "asc")
    } else {
      setSortBy(column)
      setSortDir("asc")
    }
  }

  const toggleExpand = (id: string) => {
    const newExpanded = new Set(expandedRows)
    if (newExpanded.has(id)) {
      newExpanded.delete(id)
    } else {
      newExpanded.add(id)
    }
    setExpandedRows(newExpanded)
  }

  const exportToCSV = () => {
    const headers = [
      "Event",
      "Date",
      "Venue",
      "City",
      "Section",
      "Row",
      "Qty",
      "Sold",
      "Cost/Ticket",
      "Total Cost",
      "Revenue",
      "Profit",
      "ROI %",
      "Status",
    ]
    const rows = filteredTickets.map((t) => [
      t.eventName,
      formatDate(t.eventDate),
      t.venue,
      t.city,
      t.section || "",
      t.row || "",
      t.quantity,
      t.soldQty,
      t.costPerTicket.toFixed(2),
      t.totalPurchaseCost.toFixed(2),
      t.revenue.toFixed(2),
      t.profit.toFixed(2),
      t.roi.toFixed(1),
      t.status,
    ])

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `ticket-master-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
  }

  const SortHeader = ({ column, children }: { column: string; children: React.ReactNode }) => (
    <TableHead
      className="cursor-pointer hover:bg-muted/50 select-none"
      onClick={() => toggleSort(column)}
    >
      <div className="flex items-center gap-1">
        {children}
        {sortBy === column &&
          (sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />)}
      </div>
    </TableHead>
  )

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-sm text-muted-foreground">Total Cost</div>
            <div className="text-xl font-bold">{formatCurrency(totals.totalCost)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-sm text-muted-foreground">Total Revenue</div>
            <div className="text-xl font-bold">{formatCurrency(totals.totalRevenue)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-sm text-muted-foreground">Total Profit</div>
            <div className={`text-xl font-bold ${totals.totalProfit >= 0 ? "text-green-500" : "text-red-500"}`}>
              {totals.totalProfit >= 0 ? "+" : ""}
              {formatCurrency(totals.totalProfit)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-sm text-muted-foreground">Avg ROI</div>
            <div className={`text-xl font-bold ${totals.avgROI >= 0 ? "text-green-500" : "text-red-500"}`}>
              {totals.avgROI >= 0 ? "+" : ""}
              {totals.avgROI.toFixed(1)}%
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-sm text-muted-foreground">Tickets</div>
            <div className="text-xl font-bold">
              {totals.totalSold}/{totals.totalTickets}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-sm text-muted-foreground">Open Exposure</div>
            <div className="text-xl font-bold text-orange-500">{formatCurrency(totals.totalExposure)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-sm text-muted-foreground">Events</div>
            <div className="text-xl font-bold">{filteredTickets.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search events, venues, cities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={monthFilter} onValueChange={setMonthFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Month" />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((month) => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="sold">Sold</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
                <SelectItem value="listed">Listed</SelectItem>
                <SelectItem value="held">Held</SelectItem>
                <SelectItem value="unsold">Unsold</SelectItem>
              </SelectContent>
            </Select>
            <Select value={profitFilter} onValueChange={setProfitFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Profit" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="profit">Profit Only</SelectItem>
                <SelectItem value="loss">Loss Only</SelectItem>
                <SelectItem value="break-even">Break Even</SelectItem>
              </SelectContent>
            </Select>
            <Select value={secondaryFilter} onValueChange={setSecondaryFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Purchase Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Purchases</SelectItem>
                <SelectItem value="secondary">Secondary Only</SelectItem>
                <SelectItem value="primary">Primary Only</SelectItem>
              </SelectContent>
            </Select>
            <Select 
              value={`${sortBy}-${sortDir}`} 
              onValueChange={(val) => {
                const [newSortBy, newSortDir] = val.split("-")
                setSortBy(newSortBy)
                setSortDir(newSortDir as "asc" | "desc")
              }}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="eventName-asc">Artist A-Z</SelectItem>
                <SelectItem value="eventName-desc">Artist Z-A</SelectItem>
                <SelectItem value="eventDate-asc">Date (Earliest First)</SelectItem>
                <SelectItem value="eventDate-desc">Date (Latest First)</SelectItem>
                <SelectItem value="profit-desc">Profit (High to Low)</SelectItem>
                <SelectItem value="profit-asc">Profit (Low to High)</SelectItem>
                <SelectItem value="roi-desc">ROI (High to Low)</SelectItem>
                <SelectItem value="roi-asc">ROI (Low to High)</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={exportToCSV}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <SortHeader column="eventName">Event</SortHeader>
                  <SortHeader column="eventDate">Date</SortHeader>
                  <TableHead>Venue</TableHead>
                  <TableHead>Section/Row</TableHead>
                  <TableHead className="text-center">Qty</TableHead>
                  <TableHead className="text-center">Sold</TableHead>
                  <SortHeader column="cost">Cost</SortHeader>
                  <SortHeader column="revenue">Revenue</SortHeader>
                  <SortHeader column="profit">Profit</SortHeader>
                  <SortHeader column="roi">ROI</SortHeader>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTickets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} className="text-center py-8 text-muted-foreground">
                      No tickets found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTickets.map((ticket) => (
                    <>
                      <TableRow
                        key={ticket.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => toggleExpand(ticket.id)}
                      >
                        <TableCell>
                          {expandedRows.has(ticket.id) ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </TableCell>
                        <TableCell className="font-medium max-w-[200px] truncate">{ticket.eventName}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(ticket.eventDate)}</TableCell>
                        <TableCell className="max-w-[150px] truncate">{ticket.venue}</TableCell>
                        <TableCell>
                          {ticket.section}
                          {ticket.row && ` / ${ticket.row}`}
                        </TableCell>
                        <TableCell className="text-center">{ticket.quantity}</TableCell>
                        <TableCell className="text-center">
                          {ticket.soldQty > 0 ? (
                            <span className={ticket.soldQty === ticket.quantity ? "text-green-500" : "text-yellow-500"}>
                              {ticket.soldQty}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">0</span>
                          )}
                        </TableCell>
                        <TableCell>{formatCurrency(ticket.totalPurchaseCost)}</TableCell>
                        <TableCell>{ticket.revenue > 0 ? formatCurrency(ticket.revenue) : "-"}</TableCell>
                        <TableCell>
                          {ticket.soldQty > 0 ? (
                            <span
                              className={`font-medium ${ticket.profit >= 0 ? "text-green-500" : "text-red-500"}`}
                            >
                              {ticket.profit >= 0 ? "+" : ""}
                              {formatCurrency(ticket.profit)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {ticket.soldQty > 0 ? (
                            <span
                              className={`font-medium ${ticket.roi >= 0 ? "text-green-500" : "text-red-500"}`}
                            >
                              {ticket.roi >= 0 ? "+" : ""}
                              {ticket.roi.toFixed(1)}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge
                              variant={
                                ticket.status === "sold"
                                  ? "default"
                                  : ticket.status === "partial"
                                    ? "secondary"
                                    : ticket.status === "listed"
                                      ? "outline"
                                      : "secondary"
                              }
                              className={
                                ticket.status === "sold"
                                  ? "bg-green-500"
                                  : ticket.status === "partial"
                                    ? "bg-yellow-500"
                                    : ""
                              }
                            >
                              {ticket.status}
                            </Badge>
                            {ticket.isSecondaryPurchase && (
                              <Badge variant="outline" className="text-xs bg-purple-100 text-purple-700 border-purple-300">
                                {ticket.secondaryPlatform || "Secondary"}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                      {expandedRows.has(ticket.id) && (
                        <TableRow className="bg-muted/30">
                          <TableCell colSpan={12}>
                            <div className="p-4 space-y-3">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Cost/Ticket:</span>{" "}
                                  <span className="font-medium">{formatCurrency(ticket.costPerTicket)}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Cost for Sold:</span>{" "}
                                  <span className="font-medium">{formatCurrency(ticket.costForSold)}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Remaining Exposure:</span>{" "}
                                  <span className="font-medium text-orange-500">
                                    {formatCurrency(ticket.remainingExposure)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Country:</span>{" "}
                                  <span className="font-medium">{ticket.country || "US"}</span>
                                </div>
                                {ticket.isSecondaryPurchase && (
                                  <div>
                                    <span className="text-muted-foreground">Secondary Platform:</span>{" "}
                                    <span className="font-medium text-purple-600">{ticket.secondaryPlatform || "N/A"}</span>
                                  </div>
                                )}
                              </div>
                              {ticket.sales && ticket.sales.length > 0 && (
                                <div>
                                  <div className="text-sm font-medium mb-2">Sales History:</div>
                                  <div className="space-y-1">
                                    {ticket.sales.map((sale, idx) => (
                                      <div
                                        key={idx}
                                        className="text-sm flex items-center gap-4 text-muted-foreground"
                                      >
                                        <span>{formatDate(sale.saleDate)}</span>
                                        <span>Qty: {sale.quantity}</span>
                                        <span>{formatCurrency(sale.salePrice)}</span>
                                        <span className="text-xs">{sale.platform}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {ticket.notes && (
                                <div className="text-sm">
                                  <span className="text-muted-foreground">Notes:</span> {ticket.notes}
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
