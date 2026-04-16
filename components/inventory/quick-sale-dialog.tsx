"use client"

import type React from "react"

import { useState, useMemo, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import { formatCurrency } from "@/lib/tickets"
import { LISTING_PLATFORMS } from "@/lib/types"
import type { Ticket as TicketType, Sale } from "@/lib/types"
import { Search, DollarSign, Percent } from "lucide-react"

const selectAllOnFocus = (e: React.FocusEvent<HTMLInputElement>) => {
  e.target.select()
}

interface QuickSaleDialogProps {
  tickets: TicketType[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (id: string, updates: Partial<TicketType>) => void
}

export function QuickSaleDialog({ tickets, open, onOpenChange, onSave }: QuickSaleDialogProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [quantitySold, setQuantitySold] = useState(1)
  const [totalPrice, setTotalPrice] = useState("")
  const [perTicketPrice, setPerTicketPrice] = useState("")
  const [lastEdited, setLastEdited] = useState<"total" | "perTicket">("total")
  const [platformFeePercent, setPlatformFeePercent] = useState("0")
  const [customPlatformFee, setCustomPlatformFee] = useState("")
  const [marketplaceFee, setMarketplaceFee] = useState("")
  const [salePlatform, setSalePlatform] = useState("")
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split("T")[0])

  const availableTickets = useMemo(() => {
    return tickets.filter((t) => t.status !== "sold" && t.status !== "cancelled")
  }, [tickets])

  const filteredTickets = useMemo(() => {
    if (!searchQuery) return availableTickets
    const query = searchQuery.toLowerCase()
    return availableTickets.filter(
      (t) =>
        t.eventName?.toLowerCase().includes(query) ||
        t.section?.toLowerCase().includes(query) ||
        t.seats?.toLowerCase().includes(query),
    )
  }, [availableTickets, searchQuery])

  const selectedTicket = useMemo(() => {
    return tickets.find((t) => t.id === selectedTicketId) || null
  }, [tickets, selectedTicketId])

  const remainingTickets = selectedTicket ? selectedTicket.quantity - (selectedTicket.soldCount || 0) : 0

  const costPerTicket = selectedTicket ? selectedTicket.totalPurchaseCost / selectedTicket.quantity : 0

  useEffect(() => {
    if (lastEdited === "perTicket" && perTicketPrice) {
      const perTicket = Number.parseFloat(perTicketPrice) || 0
      setTotalPrice(String(Math.round(perTicket * quantitySold * 100) / 100))
    } else if (lastEdited === "total" && totalPrice && quantitySold > 0) {
      const total = Number.parseFloat(totalPrice) || 0
      setPerTicketPrice(String(Math.round((total / quantitySold) * 100) / 100))
    }
  }, [quantitySold])

  useEffect(() => {
    if (salePlatform === "Diamond Tickets") {
      setPlatformFeePercent("5")
    } else if (salePlatform === "Lysted") {
      setPlatformFeePercent("0")
    }
  }, [salePlatform])

  const handleTotalChange = (value: string) => {
    setTotalPrice(value)
    setLastEdited("total")
    if (quantitySold > 0 && value) {
      const total = Number.parseFloat(value) || 0
      setPerTicketPrice(String(Math.round((total / quantitySold) * 100) / 100))
    }
  }

  const handlePerTicketChange = (value: string) => {
    setPerTicketPrice(value)
    setLastEdited("perTicket")
    if (value) {
      const perTicket = Number.parseFloat(value) || 0
      setTotalPrice(String(Math.round(perTicket * quantitySold * 100) / 100))
    }
  }

  const calculatedTotal = Number.parseFloat(totalPrice) || 0
  const calculatedPerTicket = Number.parseFloat(perTicketPrice) || 0
  const effectivePlatformFee = platformFeePercent === "other" ? Number.parseFloat(customPlatformFee) || 0 : Number.parseFloat(platformFeePercent) || 0
  const platformFeeAmount = calculatedTotal * (effectivePlatformFee / 100)
  const marketplaceFeeAmount = Number.parseFloat(marketplaceFee) || 0
  const totalFees = platformFeeAmount + marketplaceFeeAmount
  const netSalePrice = calculatedTotal - totalFees
  const costForSoldTickets = costPerTicket * quantitySold
  const profit = netSalePrice - costForSoldTickets
  const roi = costForSoldTickets > 0 ? (profit / costForSoldTickets) * 100 : 0

  const handleSelectTicket = (ticketId: string) => {
    setSelectedTicketId(ticketId)
    const ticket = tickets.find((t) => t.id === ticketId)
    if (ticket) {
      const remaining = ticket.quantity - (ticket.soldCount || 0)
      setQuantitySold(Math.min(remaining, quantitySold || 1))
      setSalePlatform(ticket.listingPlatform || "")
    }
  }

  const handleSubmit = () => {
    if (!selectedTicket || calculatedTotal <= 0) return

    const newSoldCount = (selectedTicket.soldCount || 0) + quantitySold
    const newStatus =
      newSoldCount >= selectedTicket.quantity ? "sold" : newSoldCount > 0 ? "partial" : selectedTicket.status

    const newSale: Sale = {
      id: `sale-${Date.now()}`,
      saleDate: saleDate,
      quantity: quantitySold,
      salePrice: netSalePrice,
      platform: salePlatform,
      createdAt: new Date().toISOString(),
    }

    const existingSales = selectedTicket.sales || []
    const totalSoldPrice = existingSales.reduce((sum, s) => sum + s.salePrice, 0) + netSalePrice

    onSave(selectedTicket.id, {
      status: newStatus,
      soldCount: newSoldCount,
      soldPrice: totalSoldPrice,
      saleDate: saleDate,
      listingPlatform: salePlatform || selectedTicket.listingPlatform,
      sales: [...existingSales, newSale],
    })

    resetForm()
    onOpenChange(false)
  }

  const resetForm = () => {
    setSelectedTicketId(null)
    setSearchQuery("")
    setQuantitySold(1)
    setTotalPrice("")
    setPerTicketPrice("")
    setLastEdited("total")
    setPlatformFeePercent("0")
    setCustomPlatformFee("")
    setMarketplaceFee("")
    setSalePlatform("")
    setSaleDate(new Date().toISOString().split("T")[0])
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) resetForm()
        onOpenChange(isOpen)
      }}
    >
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-500" />
            Record a Sale
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col gap-4">
          <div className="space-y-2">
            <Label>1. Select Ticket</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by event, section, seats..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <ScrollArea className="h-48 border rounded-md">
            <div className="p-2 space-y-1">
              {filteredTickets.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No unsold tickets found</div>
              ) : (
                filteredTickets.map((ticket) => {
                  const remaining = ticket.quantity - (ticket.soldCount || 0)
                  return (
                    <div
                      key={ticket.id}
                      className={`p-3 rounded-md cursor-pointer flex items-center gap-3 transition-colors ${
                        selectedTicketId === ticket.id
                          ? "bg-primary/10 border border-primary"
                          : "hover:bg-muted border border-transparent"
                      }`}
                      onClick={() => handleSelectTicket(ticket.id)}
                    >
                      <Checkbox checked={selectedTicketId === ticket.id} />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{ticket.eventName}</div>
                        <div className="text-sm text-muted-foreground">
                          {ticket.section}
                          {ticket.row && `, Row ${ticket.row}`}
                          {ticket.seats && ` - Seats ${ticket.seats}`}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {remaining} / {ticket.quantity} left
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Cost: {formatCurrency(ticket.totalPurchaseCost)}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>

          {selectedTicket && (
            <div className="space-y-4 pt-2 border-t">
              <Label>2. Enter Sale Details</Label>

              <div className="space-y-3">
                <Label className="text-base font-semibold">How Many Tickets Sold?</Label>
                <div className="p-3 rounded-lg border bg-muted/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">
                      Select tickets from batch of {selectedTicket.quantity}
                    </span>
                    <span className="text-sm font-medium">
                      {quantitySold} of {remainingTickets} available
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: remainingTickets }, (_, i) => i + 1).map((n) => (
                      <Button
                        key={n}
                        type="button"
                        variant={quantitySold === n ? "default" : "outline"}
                        size="sm"
                        onClick={() => setQuantitySold(n)}
                        className="min-w-[48px]"
                      >
                        {n}
                      </Button>
                    ))}
                  </div>
                  {selectedTicket.soldCount > 0 && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Already sold: {selectedTicket.soldCount} ticket{selectedTicket.soldCount > 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="platform">Platform</Label>
                <Select value={salePlatform} onValueChange={setSalePlatform}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {LISTING_PLATFORMS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Sale Price</Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-sm text-muted-foreground">Total Price</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        step="0.01"
                        value={totalPrice}
                        onChange={(e) => handleTotalChange(e.target.value)}
                        placeholder="0.00"
                        className="pl-9"
                        onFocus={selectAllOnFocus}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-sm text-muted-foreground">Per Ticket</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        step="0.01"
                        value={perTicketPrice}
                        onChange={(e) => handlePerTicketChange(e.target.value)}
                        placeholder="0.00"
                        className="pl-9"
                        onFocus={selectAllOnFocus}
                      />
                    </div>
                  </div>
                </div>
                {quantitySold > 1 && calculatedTotal > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {quantitySold} tickets × {formatCurrency(calculatedPerTicket)} = {formatCurrency(calculatedTotal)}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Fees</Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-sm text-muted-foreground">Platform Fee %</Label>
                    <div className="flex gap-2">
                      <Select value={platformFeePercent} onValueChange={setPlatformFeePercent}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="%" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0">0%</SelectItem>
                          <SelectItem value="3">3%</SelectItem>
                          <SelectItem value="5">5%</SelectItem>
                          <SelectItem value="8">8%</SelectItem>
                          <SelectItem value="10">10%</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      {platformFeePercent === "other" && (
                        <div className="relative w-20">
                          <Input
                            type="number"
                            step="0.01"
                            value={customPlatformFee}
                            onChange={(e) => setCustomPlatformFee(e.target.value)}
                            placeholder="0"
                            className="pr-6"
                            onFocus={selectAllOnFocus}
                          />
                          <Percent className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-sm text-muted-foreground">Marketplace Fee $</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        step="0.01"
                        value={marketplaceFee}
                        onChange={(e) => setMarketplaceFee(e.target.value)}
                        placeholder="0.00"
                        className="pl-9"
                        onFocus={selectAllOnFocus}
                      />
                    </div>
                  </div>
                </div>
                {calculatedTotal > 0 && (
                  <div className="p-2 rounded-lg bg-muted/50 border space-y-1">
                    {effectivePlatformFee > 0 && (
                      <div className="text-sm text-muted-foreground flex justify-between">
                        <span>Platform Fee ({effectivePlatformFee}%)</span>
                        <span className="text-red-500">-{formatCurrency(platformFeeAmount)}</span>
                      </div>
                    )}
                    {marketplaceFeeAmount > 0 && (
                      <div className="text-sm text-muted-foreground flex justify-between">
                        <span>Marketplace Fee</span>
                        <span className="text-red-500">-{formatCurrency(marketplaceFeeAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center font-medium text-sm pt-1 border-t">
                      <span>Net Sale (after fees)</span>
                      <span>{formatCurrency(netSalePrice)}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="saleDate">Sale Date</Label>
                <Input id="saleDate" type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
              </div>

              {calculatedTotal > 0 && (
                <div className="p-4 rounded-lg bg-muted">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Sale Price</span>
                    <span>{formatCurrency(calculatedTotal)}</span>
                  </div>
                  {effectivePlatformFee > 0 && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Platform Fee ({effectivePlatformFee}%)</span>
                      <span className="text-red-500">-{formatCurrency(platformFeeAmount)}</span>
                    </div>
                  )}
                  {marketplaceFeeAmount > 0 && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Marketplace Fee</span>
                      <span className="text-red-500">-{formatCurrency(marketplaceFeeAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-sm border-t pt-1 mt-1">
                    <span className="text-muted-foreground">Net Sale</span>
                    <span>{formatCurrency(netSalePrice)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Cost ({quantitySold} tickets)</span>
                    <span className="text-red-500">-{formatCurrency(costForSoldTickets)}</span>
                  </div>
                  <div className="border-t my-2" />
                  <div className="flex justify-between items-center font-bold">
                    <span>Profit</span>
                    <span className={profit >= 0 ? "text-green-500" : "text-red-500"}>
                      {profit >= 0 ? "+" : ""}
                      {formatCurrency(profit)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-medium">
                    <span className="text-muted-foreground">ROI</span>
                    <span className={roi >= 0 ? "text-green-500" : "text-red-500"}>
                      {roi >= 0 ? "+" : ""}
                      {roi.toFixed(1)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedTicket || calculatedTotal <= 0}
            className="bg-green-600 hover:bg-green-700"
          >
            <DollarSign className="h-4 w-4 mr-2" />
            Record Sale
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
