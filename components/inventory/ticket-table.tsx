"use client"

import type React from "react"
import { useState, useMemo } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MoreHorizontal, Pencil, Copy, Trash2, ChevronDown, ChevronRight, DollarSign, AlertTriangle } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import type { Ticket, TicketStatus, PriceAlert } from "@/lib/types"
import { getMarketForCountry } from "@/lib/types"
import { calculateProfit, calculateROI, PURCHASE_PLATFORMS, LISTING_PLATFORMS, STATUS_OPTIONS } from "@/lib/tickets"
import { BulkEditDialog } from "./bulk-edit-dialog"

interface TicketTableProps {
  tickets: Ticket[]
  onEdit: (ticket: Ticket) => void
  onDuplicate: (ticket: Ticket) => void
  onDelete: (id: string) => void
  onBulkDelete: (ids: string[]) => void
  onBulkEdit: (ids: string[], updates: Partial<Ticket>) => void
  onInlineUpdate: (id: string, field: keyof Ticket, value: any) => void
  onRecordSale: (ticket: Ticket) => void
  venues?: string[]
  cities?: string[]
  priceAlerts?: PriceAlert[]
}

export function TicketTable({
  tickets,
  onEdit,
  onDuplicate,
  onDelete,
  onBulkDelete,
  onBulkEdit,
  onInlineUpdate,
  onRecordSale,
  venues = [],
  cities = [],
  priceAlerts = [],
}: TicketTableProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set())
  const [editingCell, setEditingCell] = useState<{ id: string; field: keyof Ticket } | null>(null)
  const [editValue, setEditValue] = useState<string>("")
  const [bulkEditOpen, setBulkEditOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [ticketToDelete, setTicketToDelete] = useState<Ticket | null>(null)

  const handleDeleteClick = (ticket: Ticket) => {
    setTicketToDelete(ticket)
    setDeleteConfirmOpen(true)
  }

  const handleConfirmDelete = () => {
    if (ticketToDelete) {
      onDelete(ticketToDelete.id)
      setTicketToDelete(null)
      setDeleteConfirmOpen(false)
    }
  }

  const groupedTickets = useMemo(() => {
    const groups: Record<string, Ticket[]> = {}
    tickets.forEach((ticket) => {
      const key = `${ticket.eventName}-${ticket.eventDate}-${ticket.venue}`
      if (!groups[key]) {
        groups[key] = []
      }
      groups[key].push(ticket)
    })
    return groups
  }, [tickets])

  const toggleSelectAll = () => {
    if (selectedIds.size === tickets.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(tickets.map((t) => t.id)))
    }
  }

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedIds(newSelected)
  }

  const toggleEventExpand = (eventKey: string) => {
    const newExpanded = new Set(expandedEvents)
    if (newExpanded.has(eventKey)) {
      newExpanded.delete(eventKey)
    } else {
      newExpanded.add(eventKey)
    }
    setExpandedEvents(newExpanded)
  }

  const startEditing = (id: string, field: keyof Ticket, currentValue: any) => {
    setEditingCell({ id, field })
    setEditValue(String(currentValue ?? ""))
  }

  const finishEditing = (overrideValue?: string) => {
    if (editingCell) {
      const numericFields = [
        "quantity",
        "costPerTicket",
        "totalPurchaseCost",
        "purchaseFees",
        "listingPrice",
        "soldPrice",
        "sellerFees",
      ]
      const valueToUse = overrideValue !== undefined ? overrideValue : editValue
      let value: any = valueToUse
      if (numericFields.includes(editingCell.field)) {
        value = Number.parseFloat(valueToUse) || 0
      }
      onInlineUpdate(editingCell.id, editingCell.field, value)
    }
    setEditingCell(null)
    setEditValue("")
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      finishEditing()
    } else if (e.key === "Escape") {
      setEditingCell(null)
      setEditValue("")
    }
  }

  const getStatusBadge = (status: TicketStatus, ticket?: Ticket) => {
    const styles: Record<TicketStatus, string> = {
      not_listed: "bg-gray-500/20 text-gray-400 border-gray-500/30",
      dt: "bg-purple-500/20 text-purple-400 border-purple-500/30",
      viagogo: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      lysted: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
      sold: "bg-green-500/20 text-green-400 border-green-500/30",
      partial: "bg-orange-500/20 text-orange-400 border-orange-500/30",
      other: "bg-slate-500/20 text-slate-400 border-slate-500/30",
    }

    // Show ticket count for partial sales
    const label =
      status === "partial" && ticket ? `${ticket.soldCount || 0}/${ticket.quantity} sold` : status.replace("_", " ")

    return (
      <Badge variant="outline" className={`${styles[status]} capitalize`}>
        {label}
      </Badge>
    )
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-"
    const date = new Date(dateStr)
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    const year = String(date.getFullYear()).slice(-2)
    return `${month}/${day}/${year}`
  }

  const renderEditableCell = (
    ticket: Ticket,
    field: keyof Ticket,
    value: any,
    type: "text" | "number" | "quantity" | "select" | "status" = "text",
  ) => {
    const isEditing = editingCell?.id === ticket.id && editingCell?.field === field

    if (isEditing) {
      if (type === "select" && field === "purchasePlatform") {
        return (
          <Select
            value={editValue}
            onValueChange={(v) => {
              finishEditing(v)
            }}
          >
            <SelectTrigger className="h-7 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PURCHASE_PLATFORMS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      }
      if (type === "select" && field === "listingPlatform") {
        return (
          <Select
            value={editValue}
            onValueChange={(v) => {
              finishEditing(v)
            }}
          >
            <SelectTrigger className="h-7 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LISTING_PLATFORMS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      }
      if (type === "status") {
        return (
          <Select
            value={editValue}
            onValueChange={(v) => {
              finishEditing(v)
            }}
          >
            <SelectTrigger className="h-7 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s.value} value={s.value} className="capitalize">
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      }
      return (
        <Input
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={finishEditing}
          onKeyDown={handleKeyDown}
          type={type === "quantity" ? "number" : type}
          className="h-7 text-xs"
          autoFocus
        />
      )
    }

    const displayValue =
      type === "number" && typeof value === "number"
        ? formatCurrency(value)
        : type === "quantity" && typeof value === "number"
          ? value.toString()
          : value || "-"

    return (
      <div
        className="cursor-pointer hover:bg-muted/50 px-1 py-0.5 rounded min-h-[24px] flex items-center"
        onClick={() => startEditing(ticket.id, field, value)}
      >
        {displayValue}
      </div>
    )
  }

  const renderQtySold = (ticket: Ticket) => {
    const soldCount = ticket.soldCount || 0
    const total = ticket.quantity || 0
    const allSold = soldCount >= total && total > 0
    const noneSold = soldCount === 0

    return (
      <span className={allSold ? "text-green-400 font-medium" : noneSold ? "text-red-400" : "text-yellow-400"}>
        {soldCount} / {total}
      </span>
    )
  }

  const getProfitColor = (ticket: Ticket) => {
    const soldCount = ticket.soldCount || 0
    const total = ticket.quantity || 0
    const profit = calculateProfit(ticket)

    // No sales yet - neutral
    if (soldCount === 0) return "text-muted-foreground"

    // Partial sale - orange
    if (soldCount < total) return "text-orange-400"

    // Full sale - green if profit, red if loss
    return profit >= 0 ? "text-green-400" : "text-red-400"
  }

  const getGroupProfitColor = (totalSold: number, totalQty: number, profit: number) => {
    // No sales yet - neutral
    if (totalSold === 0) return "text-muted-foreground"

    // Partial sale - orange
    if (totalSold < totalQty) return "text-orange-400"

    // Full sale - green if profit, red if loss
    return profit >= 0 ? "text-green-400" : "text-red-400"
  }

  const alertsByTicketId = useMemo(() => {
    const map = new Map<string, PriceAlert[]>()
    priceAlerts.forEach((alert) => {
      if (!alert.isRead) {
        const existing = map.get(alert.ticketId) || []
        existing.push(alert)
        map.set(alert.ticketId, existing)
      }
    })
    return map
  }, [priceAlerts])

  const getMarketBadge = (country: string) => {
    const market = getMarketForCountry(country)
    if (market === "IL") {
      return (
        <Badge variant="outline" className="ml-1 text-[10px] px-1 py-0 bg-blue-500/10 text-blue-500 border-blue-500/30">
          IL
        </Badge>
      )
    }
    if (country === "CA") {
      return (
        <Badge variant="outline" className="ml-1 text-[10px] px-1 py-0 bg-red-500/10 text-red-500 border-red-500/30">
          CA
        </Badge>
      )
    }
    return (
      <Badge variant="outline" className="ml-1 text-[10px] px-1 py-0 bg-green-500/10 text-green-500 border-green-500/30">
        US
      </Badge>
    )
  }

  const getAlertIcon = (ticketId: string) => {
    const alerts = alertsByTicketId.get(ticketId)
    if (!alerts || alerts.length === 0) return null

    const hasCritical = alerts.some((a) => a.severity === "critical")
    const hasWarning = alerts.some((a) => a.severity === "warning")

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <AlertTriangle
              className={`h-3.5 w-3.5 ml-1 inline-block ${
                hasCritical ? "text-red-500" : hasWarning ? "text-yellow-500" : "text-blue-500"
              }`}
            />
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-xs space-y-1">
              {alerts.map((a) => (
                <div key={a.id}>{a.message}</div>
              ))}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  const selectedTickets = useMemo(() => {
    return tickets.filter((t) => selectedIds.has(t.id))
  }, [tickets, selectedIds])

  const handleBulkEditSave = (updates: Partial<Ticket>) => {
    onBulkEdit(Array.from(selectedIds), updates)
    setSelectedIds(new Set())
  }

  return (
    <div className="space-y-4">
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
          <span className="text-sm text-muted-foreground">{selectedIds.size} selected</span>
          <Button variant="secondary" size="sm" onClick={() => setBulkEditOpen(true)}>
            <Pencil className="h-4 w-4 mr-1" />
            Edit Selected
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              onBulkDelete(Array.from(selectedIds))
              setSelectedIds(new Set())
            }}
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Delete Selected
          </Button>
        </div>
      )}

      <div className="border rounded-lg overflow-hidden">
        <div className="custom-scrollbar">
          <Table className="w-full table-fixed">
            <TableHeader className="sticky top-0 bg-card z-10">
              <TableRow className="hover:bg-transparent border-border">
                <TableHead className="w-8">
                  <Checkbox
                    checked={selectedIds.size === tickets.length && tickets.length > 0}
                    onCheckedChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead className="w-[14%]">Event</TableHead>
                <TableHead className="w-[6%]">Date</TableHead>
                <TableHead className="w-[10%]">Venue</TableHead>
                <TableHead className="w-[6%]">Sec</TableHead>
                <TableHead className="w-[4%]">Row</TableHead>
                <TableHead className="w-[5%]">Seats</TableHead>
                <TableHead className="w-[3%]">Qty</TableHead>
                <TableHead className="w-[4%]">Sold</TableHead>
                <TableHead className="w-[6%]">$/Tkt</TableHead>
                <TableHead className="w-[6%]">Cost</TableHead>
                <TableHead className="w-[6%]">$ Sold</TableHead>
                <TableHead className="w-[6%]">Status</TableHead>
                <TableHead className="w-[5%]">Profit</TableHead>
                <TableHead className="w-[4%]">ROI</TableHead>
                <TableHead className="w-[7%]">Platform</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(groupedTickets).map(([eventKey, eventTickets]) => {
                const isExpanded = expandedEvents.has(eventKey) || Object.keys(groupedTickets).length <= 3
                const firstTicket = eventTickets[0]

                const totalQty = eventTickets.reduce((sum, t) => sum + t.quantity, 0)
                const totalSold = eventTickets.reduce((sum, t) => sum + (t.soldCount || 0), 0)
                const totalCost = eventTickets.reduce((sum, t) => sum + t.totalPurchaseCost, 0)
                const totalSales = eventTickets.reduce((sum, t) => sum + (t.soldPrice || 0), 0)
                const realizedProfit = eventTickets.reduce((sum, t) => {
                  if (t.soldPrice > 0 || (t.sales && t.sales.length > 0)) {
                    return sum + calculateProfit(t)
                  }
                  return sum
                }, 0)
                const soldTicketsCost = eventTickets.reduce((sum, t) => {
                  if (t.soldPrice > 0 || (t.sales && t.sales.length > 0)) {
                    const soldRatio = (t.soldCount || 0) / t.quantity
                    return sum + t.totalPurchaseCost * soldRatio
                  }
                  return sum
                }, 0)
                const groupROI = soldTicketsCost > 0 ? (realizedProfit / soldTicketsCost) * 100 : 0
                const groupProfitColor = getGroupProfitColor(totalSold, totalQty, realizedProfit)

                if (eventTickets.length === 1) {
                  const ticket = eventTickets[0]
                  const profit = calculateProfit(ticket)
                  const roi = calculateROI(ticket)
                  const profitColorClass = getProfitColor(ticket)

                  return (
                    <TableRow key={ticket.id} className="hover:bg-muted/30 border-border">
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(ticket.id)}
                          onCheckedChange={() => toggleSelect(ticket.id)}
                        />
                      </TableCell>
                      <TableCell
                        className="font-medium truncate max-w-[120px] overflow-hidden"
                        title={ticket.eventName}
                      >
                        <div className="flex items-center">
                          {renderEditableCell(ticket, "eventName", ticket.eventName)}
                          {getMarketBadge(ticket.country)}
                          {getAlertIcon(ticket.id)}
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(ticket.eventDate)}</TableCell>
                      <TableCell className="text-xs truncate max-w-[100px]" title={ticket.venue}>
                        {ticket.venue || "-"}
                      </TableCell>
                      <TableCell>{renderEditableCell(ticket, "section", ticket.section)}</TableCell>
                      <TableCell>{renderEditableCell(ticket, "row", ticket.row)}</TableCell>
                      <TableCell>{renderEditableCell(ticket, "seatNumbers", ticket.seatNumbers)}</TableCell>
                      <TableCell>{renderEditableCell(ticket, "quantity", ticket.quantity, "quantity")}</TableCell>
                      <TableCell>{renderQtySold(ticket)}</TableCell>
                      <TableCell>
                        {formatCurrency(ticket.ticketPrice || ticket.totalPurchaseCost / ticket.quantity)}
                      </TableCell>
                      <TableCell>{formatCurrency(ticket.totalPurchaseCost)}</TableCell>
                      <TableCell>
                        {editingCell?.id === ticket.id && editingCell?.field === "status" ? (
                          renderEditableCell(ticket, "status", ticket.status, "status")
                        ) : (
                          <div
                            onClick={() => startEditing(ticket.id, "status", ticket.status)}
                            className="cursor-pointer"
                          >
                            {getStatusBadge(ticket.status, ticket)}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className={profitColorClass}>{formatCurrency(profit)}</TableCell>
                      <TableCell className={groupProfitColor}>{formatCurrency(realizedProfit)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{ticket.listingPlatform || "-"}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {ticket.status !== "sold" && ticket.status !== "cancelled" && (
                              <DropdownMenuItem onClick={() => onRecordSale(ticket)}>
                                <DollarSign className="h-4 w-4 mr-2" />
                                Record Sale
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => onEdit(ticket)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onDuplicate(ticket)}>
                              <Copy className="h-4 w-4 mr-2" />
                              Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDeleteClick(ticket)} className="text-destructive">
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                }

                return (
                  <>
                    <TableRow
                      key={eventKey}
                      className="hover:bg-muted/30 border-border cursor-pointer bg-muted/10"
                      onClick={() => toggleEventExpand(eventKey)}
                    >
                      <TableCell>
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                      </TableCell>
                      <TableCell
                        className="font-medium truncate max-w-[120px] overflow-hidden"
                        title={firstTicket.eventName}
                      >
                        <div className="flex items-center">
                          {firstTicket.eventName}
                          {getMarketBadge(firstTicket.country)}
                          <span className="ml-2 text-xs text-muted-foreground">({eventTickets.length} batches)</span>
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(firstTicket.eventDate)}</TableCell>
                      <TableCell className="text-xs truncate max-w-[100px]" title={firstTicket.venue}>
                        {firstTicket.venue || "-"}
                      </TableCell>
                      <TableCell></TableCell>
                      <TableCell></TableCell>
                      <TableCell></TableCell>
                      <TableCell className="font-medium">{totalQty}</TableCell>
                      <TableCell>
                        <span
                          className={
                            totalSold === totalQty
                              ? "text-green-400 font-medium"
                              : totalSold > 0
                                ? "text-yellow-400"
                                : "text-red-400"
                          }
                        >
                          {totalSold} / {totalQty}
                        </span>
                      </TableCell>
                      <TableCell>{formatCurrency(totalCost / totalQty)}</TableCell>
                      <TableCell>{formatCurrency(totalCost)}</TableCell>
                      <TableCell>
                        {totalSold === 0 ? (
                          <Badge variant="secondary" className="text-xs">
                            Not Sold
                          </Badge>
                        ) : totalSold === totalQty ? (
                          <Badge variant="default" className="bg-green-600 text-xs">
                            Sold
                          </Badge>
                        ) : (
                          <Badge variant="default" className="bg-yellow-600 text-xs">
                            {totalSold}/{totalQty} sold
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{totalSales > 0 ? formatCurrency(totalSales) : "-"}</TableCell>
                      <TableCell className={`${groupProfitColor} font-medium`}>
                        {formatCurrency(realizedProfit)}
                      </TableCell>
                      <TableCell className={`${groupProfitColor} font-medium`}>
                        {totalSold > 0 ? `${groupROI.toFixed(1)}%` : "-"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {eventTickets[0].listingPlatform || "-"}
                      </TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                    {isExpanded &&
                      [...eventTickets]
                        .sort((a, b) => {
                          const aIsSold = a.status === "sold" || (a.soldCount || 0) >= a.quantity
                          const bIsSold = b.status === "sold" || (b.soldCount || 0) >= b.quantity

                          // Unsold tickets first
                          if (aIsSold !== bIsSold) {
                            return aIsSold ? 1 : -1
                          }

                          // Within same sold/unsold group, sort by section alphabetically
                          const sectionCompare = (a.section || "").localeCompare(b.section || "")
                          if (sectionCompare !== 0) return sectionCompare

                          // Then by row
                          const rowCompare = (a.row || "").localeCompare(b.row || "", undefined, { numeric: true })
                          if (rowCompare !== 0) return rowCompare

                          // Then by seat numbers
                          return (a.seatNumbers || "").localeCompare(b.seatNumbers || "", undefined, { numeric: true })
                        })
                        .map((ticket) => {
                          const profit = calculateProfit(ticket)
                          const roi = calculateROI(ticket)
                          const childProfitColor = getProfitColor(ticket)

                          return (
                            <TableRow key={ticket.id} className="hover:bg-muted/30 border-border bg-muted/5">
                              <TableCell className="pl-6">
                                <Checkbox
                                  checked={selectedIds.has(ticket.id)}
                                  onCheckedChange={() => toggleSelect(ticket.id)}
                                />
                              </TableCell>
                              <TableCell className="text-muted-foreground text-xs">↳ Batch</TableCell>
                              <TableCell></TableCell>
                              <TableCell></TableCell>
                              <TableCell>{renderEditableCell(ticket, "section", ticket.section)}</TableCell>
                              <TableCell>{renderEditableCell(ticket, "row", ticket.row)}</TableCell>
                              <TableCell>{renderEditableCell(ticket, "seatNumbers", ticket.seatNumbers)}</TableCell>
                              <TableCell>
                                {renderEditableCell(ticket, "quantity", ticket.quantity, "quantity")}
                              </TableCell>
                              <TableCell>{renderQtySold(ticket)}</TableCell>
                              <TableCell>
                                {formatCurrency(ticket.ticketPrice || ticket.totalPurchaseCost / ticket.quantity)}
                              </TableCell>
                              <TableCell>{formatCurrency(ticket.totalPurchaseCost)}</TableCell>
                              <TableCell>
                                {renderEditableCell(ticket, "soldPrice", ticket.soldPrice, "number")}
                              </TableCell>
                              <TableCell>
                                {editingCell?.id === ticket.id && editingCell?.field === "status" ? (
                                  renderEditableCell(ticket, "status", ticket.status, "status")
                                ) : (
                                  <div
                                    onClick={() => startEditing(ticket.id, "status", ticket.status)}
                                    className="cursor-pointer"
                                  >
                                    {getStatusBadge(ticket.status, ticket)}
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className={childProfitColor}>{formatCurrency(profit)}</TableCell>
                              <TableCell className={childProfitColor}>{roi.toFixed(1)}%</TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {ticket.listingPlatform || "-"}
                              </TableCell>
                              <TableCell>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    {ticket.status !== "sold" && ticket.status !== "cancelled" && (
                                      <DropdownMenuItem onClick={() => onRecordSale(ticket)}>
                                        <DollarSign className="h-4 w-4 mr-2" />
                                        Record Sale
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem onClick={() => onEdit(ticket)}>
                                      <Pencil className="h-4 w-4 mr-2" />
                                      Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => onDuplicate(ticket)}>
                                      <Copy className="h-4 w-4 mr-2" />
                                      Duplicate
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDeleteClick(ticket)} className="text-destructive">
                                      <Trash2 className="h-4 w-4 mr-1" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                  </>
                )
              })}
              {tickets.length === 0 && (
                <TableRow>
                  <TableCell colSpan={16} className="h-32 text-center text-muted-foreground">
                    No tickets yet. Add your first ticket to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      <BulkEditDialog
        open={bulkEditOpen}
        onOpenChange={setBulkEditOpen}
        selectedTickets={selectedTickets}
        onSave={handleBulkEditSave}
        venues={venues}
        cities={cities}
      />
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this ticket?</AlertDialogTitle>
            <AlertDialogDescription>
              {ticketToDelete && (
                <>
                  <strong>{ticketToDelete.eventName}</strong> - {ticketToDelete.section && `Sec ${ticketToDelete.section}`}{ticketToDelete.row && `, Row ${ticketToDelete.row}`}{ticketToDelete.seatNumbers && `, Seats ${ticketToDelete.seatNumbers}`}
                  <br />
                  This action cannot be undone.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
