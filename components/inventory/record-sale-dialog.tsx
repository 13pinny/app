"use client"

import type React from "react"

import { DialogFooter } from "@/components/ui/dialog"
import { DollarSign, Calendar, Pencil, Trash2, Check, X, Percent, ChevronUp, ChevronDown } from "lucide-react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { type Ticket as TicketType, type Sale, LISTING_PLATFORMS } from "@/lib/types"
import { formatCurrency } from "@/lib/tickets"

interface RecordSaleDialogProps {
  ticket: TicketType | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (id: string, updates: Partial<TicketType>) => void
}

export function RecordSaleDialog({ ticket, open, onOpenChange, onSave }: RecordSaleDialogProps) {
  const [quantitySold, setQuantitySold] = useState("1")
  const [totalPrice, setTotalPrice] = useState("")
  const [perTicketPrice, setPerTicketPrice] = useState("")
  const [lastEdited, setLastEdited] = useState<"total" | "perTicket">("total")
  const [platformFeePercent, setPlatformFeePercent] = useState("0")
  const [customPlatformFee, setCustomPlatformFee] = useState("")
  const [marketplaceFee, setMarketplaceFee] = useState("")
  const [saleDate, setSaleDate] = useState("")
  const [platform, setPlatform] = useState("")
  const [showHistory, setShowHistory] = useState(false)
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null)
  const [editingValues, setEditingValues] = useState<{
    quantity: number
    salePrice: string
    platform: string
    saleDate: string
    feePercent: string
  }>({ quantity: 1, salePrice: "", platform: "", saleDate: "", feePercent: "0" })

  useEffect(() => {
    if (ticket) {
      const remaining = ticket.quantity - (ticket.soldCount || 0)
      setQuantitySold(String(Math.min(1, remaining)))
      setTotalPrice("")
      setPerTicketPrice("")
      setLastEdited("total")
      setPlatformFeePercent("0")
      setCustomPlatformFee("")
      setMarketplaceFee("")
      setSaleDate(new Date().toISOString().split("T")[0])
      setPlatform(ticket.listingPlatform || "")
      setEditingSaleId(null)
    }
  }, [ticket])

  useEffect(() => {
    if (platform === "Diamond Tickets") {
      setPlatformFeePercent("5")
    } else if (platform === "Lysted") {
      setPlatformFeePercent("0")
    }
  }, [platform])

  useEffect(() => {
    if (ticket && ticket.sales && ticket.sales.length > 0) {
      setShowHistory(true)
    }
  }, [ticket])

  const handleTotalChange = (value: string) => {
    setTotalPrice(value)
    setLastEdited("total")
    const qty = Number.parseInt(quantitySold) || 0
    if (qty > 0 && value) {
      const total = Number.parseFloat(value) || 0
      setPerTicketPrice(String(Math.round((total / qty) * 100) / 100))
    }
  }

  const handlePerTicketChange = (value: string) => {
    setPerTicketPrice(value)
    setLastEdited("perTicket")
    const qty = Number.parseInt(quantitySold) || 0
    if (value) {
      const perTicket = Number.parseFloat(value) || 0
      setTotalPrice(String(Math.round(perTicket * qty * 100) / 100))
    }
  }

  const effectivePlatformFee = platformFeePercent === "other" ? Number.parseFloat(customPlatformFee) || 0 : Number.parseFloat(platformFeePercent) || 0
  const platformFeeAmount = Number.parseFloat(totalPrice) * (effectivePlatformFee / 100)
  const marketplaceFeeAmount = Number.parseFloat(marketplaceFee) || 0
  const totalFees = platformFeeAmount + marketplaceFeeAmount
  const netSalePrice = Number.parseFloat(totalPrice) - totalFees

  const costForSoldTickets = (ticket?.costPerTicket || 0) * Number.parseInt(quantitySold)
  const estimatedProfit = netSalePrice - costForSoldTickets
  const estimatedROI = costForSoldTickets > 0 ? (estimatedProfit / costForSoldTickets) * 100 : 0

  const handleAddSale = () => {
    if (!ticket || !Number.parseInt(quantitySold) || !Number.parseFloat(totalPrice) || !platform) return

    const newSale: Sale = {
      id: `sale-${Date.now()}`,
      saleDate: saleDate,
      quantity: Number.parseInt(quantitySold),
      salePrice: netSalePrice,
      platform: platform,
      createdAt: new Date().toISOString(),
    }

    const updatedSales = [...(ticket.sales || []), newSale]
    const newSoldCount = (ticket.soldCount || 0) + Number.parseInt(quantitySold)
    const newTotalSoldPrice = (ticket.sales?.reduce((sum, s) => sum + s.salePrice, 0) || 0) + netSalePrice

    let newStatus: TicketType["status"] = ticket.status
    if (newSoldCount >= ticket.quantity) {
      newStatus = "sold"
    } else if (newSoldCount > 0) {
      newStatus = "partial"
    }

    onSave(ticket.id, {
      sales: updatedSales,
      soldCount: newSoldCount,
      soldPrice: newTotalSoldPrice,
      status: newStatus,
      saleDate: saleDate,
      listingPlatform: platform,
    })

    setQuantitySold("1")
    setTotalPrice("")
    setPerTicketPrice("")
    setPlatformFeePercent("0")
    setCustomPlatformFee("")
    setMarketplaceFee("")

    if (newSoldCount >= ticket.quantity) {
      onOpenChange(false)
    }
  }

  const handleDeleteSale = (saleId: string) => {
    const saleToDelete = ticket?.sales?.find((s) => s.id === saleId)
    if (!saleToDelete) return

    const updatedSales = ticket.sales?.filter((s) => s.id !== saleId) || []
    const newSoldCount = (ticket.soldCount || 0) - saleToDelete.quantity
    const newTotalSoldPrice = (ticket.sales?.reduce((sum, s) => sum + s.salePrice, 0) || 0) - saleToDelete.salePrice

    let newStatus: TicketType["status"] = ticket.status
    if (newSoldCount === 0) {
      newStatus = ticket.listingPlatform ? "listed" : "held"
    } else if (newSoldCount < ticket.quantity) {
      newStatus = "partial"
    }

    onSave(ticket.id, {
      sales: updatedSales,
      soldCount: newSoldCount,
      soldPrice: newTotalSoldPrice,
      status: newStatus,
    })
  }

  const handleStartEdit = (sale: Sale) => {
    setEditingSaleId(sale.id)
    setEditingValues({
      quantity: sale.quantity,
      salePrice: String(sale.salePrice),
      platform: sale.platform,
      saleDate: sale.saleDate,
      feePercent: "0",
    })
  }

  const handleCancelEdit = () => {
    setEditingSaleId(null)
    setEditingValues({ quantity: 1, salePrice: "", platform: "", saleDate: "", feePercent: "0" })
  }

  const handleSaveEdit = (saleId: string) => {
    const saleToEdit = ticket?.sales?.find((s) => s.id === saleId)
    if (!saleToEdit) return

    const newQuantity = editingValues.quantity
    const newSalePrice = Number.parseFloat(editingValues.salePrice) || 0
    const newEffectiveFee =
      editingValues.feePercent === "other"
        ? Number.parseFloat(customFee) || 0
        : Number.parseFloat(editingValues.feePercent) || 0
    const newFeeAmount = newSalePrice * (newEffectiveFee / 100)
    const newNetSalePrice = newSalePrice - newFeeAmount

    if (!newQuantity || !newSalePrice || !editingValues.platform) return

    const quantityDiff = newQuantity - saleToEdit.quantity
    const priceDiff = newNetSalePrice - saleToEdit.salePrice

    const maxAllowed = ticket.quantity - (ticket.soldCount || 0) + saleToEdit.quantity
    if (newQuantity > maxAllowed) {
      return
    }

    const updatedSales =
      ticket.sales?.map((s) =>
        s.id === saleId
          ? {
              ...s,
              quantity: newQuantity,
              salePrice: newNetSalePrice,
              platform: editingValues.platform,
              saleDate: editingValues.saleDate,
            }
          : s,
      ) || []

    const newSoldCount = (ticket.soldCount || 0) + quantityDiff
    const newTotalSoldPrice = (ticket.sales?.reduce((sum, s) => sum + s.salePrice, 0) || 0) + priceDiff

    let newStatus: TicketType["status"] = ticket.status
    if (newSoldCount >= ticket.quantity) {
      newStatus = "sold"
    } else if (newSoldCount > 0) {
      newStatus = "partial"
    } else {
      newStatus = ticket.listingPlatform ? "listed" : "held"
    }

    onSave(ticket.id, {
      sales: updatedSales,
      soldCount: newSoldCount,
      soldPrice: newTotalSoldPrice,
      status: newStatus,
    })

    setEditingSaleId(null)
    setEditingValues({ quantity: 1, salePrice: "", platform: "", saleDate: "", feePercent: "0" })
  }

  const selectAllOnFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select()
  }

  if (!ticket) return null

  const soldCount = ticket.soldCount || 0
  const remainingTickets = ticket.quantity - soldCount
  const existingSales = ticket.sales || []

  const qtySold = Number.parseInt(quantitySold) || 0
  const salePriceNum = Number.parseFloat(totalPrice) || 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-500" />
            Record Sale
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          <div className="space-y-5 py-2">
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <div className="font-medium">{ticket.eventName}</div>
              <div className="text-sm text-muted-foreground">
                {ticket.section} {ticket.row && `Row ${ticket.row}`} • Seats {ticket.seatNumbers}
              </div>
              <div className="text-sm flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <DollarSign className="h-3 w-3" />
                  {ticket.quantity} tickets
                </span>
                <span>Cost: {formatCurrency(ticket.totalPurchaseCost)}</span>
                <span className="text-muted-foreground">({formatCurrency(ticket.costPerTicket)}/ea)</span>
              </div>
              <div className="flex items-center gap-2 pt-1 text-sm">
                <span className={soldCount > 0 ? "text-green-500 font-medium" : "text-muted-foreground"}>
                  {soldCount} sold
                </span>
                <span className="text-muted-foreground">•</span>
                <span className={remainingTickets > 0 ? "text-orange-500 font-medium" : "text-muted-foreground"}>
                  {remainingTickets} remaining
                </span>
              </div>
            </div>

            {existingSales.length > 0 && (
              <div className="space-y-2">
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="flex items-center gap-2 text-sm font-medium hover:text-primary w-full justify-between bg-muted/50 p-2 rounded"
                >
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    <span>Sales History ({existingSales.length})</span>
                    <span className="text-muted-foreground">
                      - {formatCurrency(existingSales.reduce((sum, s) => sum + s.salePrice, 0))} total
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Pencil className="h-3 w-3" />
                    Click to {showHistory ? "hide" : "edit"}
                    {showHistory ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </button>
                {showHistory && (
                  <ScrollArea className="h-[180px] rounded border p-2">
                    <div className="space-y-2">
                      {existingSales.map((sale) => (
                        <div key={sale.id} className="bg-muted/30 rounded p-2">
                          {editingSaleId === sale.id ? (
                            <div className="space-y-2">
                              <div className="flex gap-2">
                                <div className="flex-1">
                                  <Label className="text-xs">Qty</Label>
                                  <Input
                                    type="number"
                                    min="1"
                                    max={remainingTickets + sale.quantity}
                                    value={editingValues.quantity}
                                    onChange={(e) =>
                                      setEditingValues({
                                        ...editingValues,
                                        quantity: Number.parseInt(e.target.value) || 1,
                                      })
                                    }
                                    className="h-8 w-20"
                                    onFocus={selectAllOnFocus}
                                  />
                                </div>
                                <div className="flex-1">
                                  <Label className="text-xs">Total Sale Price</Label>
                                  <Input
                                    type="number"
                                    value={editingValues.salePrice}
                                    onChange={(e) => setEditingValues({ ...editingValues, salePrice: e.target.value })}
                                    className="h-8"
                                    onFocus={selectAllOnFocus}
                                  />
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <div className="flex-1">
                                  <Label className="text-xs">Platform</Label>
                                  <Select
                                    value={editingValues.platform}
                                    onValueChange={(v) => setEditingValues({ ...editingValues, platform: v })}
                                  >
                                    <SelectTrigger className="h-8">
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
                                </div>
                                <div className="flex-1">
                                  <Label className="text-xs">Date</Label>
                                  <Input
                                    type="date"
                                    value={editingValues.saleDate}
                                    onChange={(e) => setEditingValues({ ...editingValues, saleDate: e.target.value })}
                                    className="h-8"
                                  />
                                </div>
                                <div className="flex-1">
                                  <Label className="text-xs">Fee</Label>
                                  <Select
                                    value={editingValues.feePercent}
                                    onValueChange={(v) => setEditingValues({ ...editingValues, feePercent: v })}
                                  >
                                    <SelectTrigger className="h-8">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="0">No Fee (0%)</SelectItem>
                                      <SelectItem value="3">3%</SelectItem>
                                      <SelectItem value="5">5%</SelectItem>
                                      <SelectItem value="8">8%</SelectItem>
                                      <SelectItem value="10">10%</SelectItem>
                                      <SelectItem value="other">Other</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="sm" onClick={handleCancelEdit} className="h-7">
                                  <X className="h-3 w-3 mr-1" />
                                  Cancel
                                </Button>
                                <Button size="sm" onClick={() => handleSaveEdit(sale.id)} className="h-7">
                                  <Check className="h-3 w-3 mr-1" />
                                  Save
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between text-sm">
                              <div>
                                <span className="font-medium">{sale.quantity}x</span> • {formatCurrency(sale.salePrice)}{" "}
                                • {sale.platform}
                                <span className="text-muted-foreground ml-2">
                                  {new Date(sale.saleDate).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => handleStartEdit(sale)}
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-destructive hover:text-destructive"
                                  onClick={() => handleDeleteSale(sale.id)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </div>
            )}

            {remainingTickets > 0 ? (
              <>
                <div className="space-y-3">
                  <Label className="text-base font-semibold">How Many Tickets Sold?</Label>
                  <div className="p-3 rounded-lg border bg-muted/30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">
                        Select tickets from batch of {ticket.quantity}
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
                          variant={quantitySold === String(n) ? "default" : "outline"}
                          size="sm"
                          onClick={() => setQuantitySold(String(n))}
                          className="min-w-[48px]"
                        >
                          <DollarSign className="h-3 w-3 mr-1" />
                          {n}
                        </Button>
                      ))}
                    </div>
                    {ticket.soldCount > 0 && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Already sold: {ticket.soldCount} ticket{ticket.soldCount > 1 ? "s" : ""}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Platform</Label>
                  <Select value={platform} onValueChange={setPlatform}>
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

                <div className="space-y-3">
                  <Label className="text-base font-semibold">Sale Price</Label>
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
                  {qtySold > 1 && salePriceNum > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {qtySold} tickets × {formatCurrency(Number.parseFloat(perTicketPrice) || 0)} ={" "}
                      {formatCurrency(salePriceNum)}
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  <Label className="text-base font-semibold">Fees</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-sm text-muted-foreground">Platform Fee %</Label>
                      <div className="flex gap-2">
                        <Select value={platformFeePercent} onValueChange={setPlatformFeePercent}>
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select %" />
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
                              onFocus={selectAllOnFocus}
                              placeholder="0"
                              className="pr-6"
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
                          onFocus={selectAllOnFocus}
                          placeholder="0.00"
                          className="pl-9"
                        />
                      </div>
                    </div>
                  </div>
                  {salePriceNum > 0 && (
                    <div className="p-3 rounded-lg bg-muted/50 border space-y-1">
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
                      <div className="flex justify-between items-center font-medium pt-1 border-t">
                        <span>Net Sale (after fees)</span>
                        <span className="text-lg">{formatCurrency(netSalePrice)}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Sale Date</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="date"
                      value={saleDate}
                      onChange={(e) => setSaleDate(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-muted">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Sale Price</span>
                    <span>{formatCurrency(salePriceNum)}</span>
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
                    <span className="text-muted-foreground">Cost ({qtySold} tickets)</span>
                    <span className="text-red-500">-{formatCurrency(costForSoldTickets)}</span>
                  </div>
                  <div className="border-t my-2" />
                  <div className="flex justify-between items-center font-bold">
                    <span>Profit</span>
                    <span className={estimatedProfit >= 0 ? "text-green-500" : "text-red-500"}>
                      {estimatedProfit >= 0 ? "+" : ""}
                      {formatCurrency(estimatedProfit)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-medium">
                    <span className="text-muted-foreground">ROI</span>
                    <span className={estimatedROI >= 0 ? "text-green-500" : "text-red-500"}>
                      {estimatedROI >= 0 ? "+" : ""}
                      {estimatedROI.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-4 text-muted-foreground">All tickets have been sold!</div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleAddSale}
            disabled={!qtySold || !salePriceNum || !platform || remainingTickets === 0}
            className="bg-green-600 hover:bg-green-700"
          >
            Record Sale
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
