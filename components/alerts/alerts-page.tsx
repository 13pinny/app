"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle,
  DollarSign,
  Eye,
  EyeOff,
  Trash2,
  TrendingDown,
  TrendingUp,
  Clock,
  Calendar,
  Plus,
  RefreshCw,
} from "lucide-react"
import type { PriceWatch, PriceAlert, Ticket, AlertType } from "@/lib/types"

interface AlertsPageProps {
  priceWatches: PriceWatch[]
  priceAlerts: PriceAlert[]
  tickets: Ticket[]
  onAddPriceWatch: (watch: Omit<PriceWatch, "id" | "createdAt" | "updatedAt">) => Promise<void>
  onDeletePriceWatch: (id: string) => Promise<void>
  onTogglePriceWatch: (id: string, isActive: boolean) => Promise<void>
  onUpdateMarketPrice: (watchId: string, price: number) => Promise<void>
  onMarkAlertRead: (id: string) => Promise<void>
  onMarkAllAlertsRead: () => Promise<void>
  onDeleteAlert: (id: string) => Promise<void>
  onClearAllAlerts: () => Promise<void>
  onRunAlertCheck: () => Promise<void>
}

const alertTypeConfig: Record<AlertType, { icon: typeof AlertTriangle; label: string; color: string }> = {
  underpriced: { icon: TrendingDown, label: "Underpriced", color: "text-red-500" },
  overpriced: { icon: TrendingUp, label: "Overpriced", color: "text-blue-500" },
  price_drop: { icon: TrendingDown, label: "Price Drop", color: "text-orange-500" },
  price_spike: { icon: TrendingUp, label: "Price Spike", color: "text-green-500" },
  stale_listing: { icon: Clock, label: "Stale Listing", color: "text-yellow-500" },
  event_approaching: { icon: Calendar, label: "Event Soon", color: "text-purple-500" },
}

export function AlertsPage({
  priceWatches,
  priceAlerts,
  tickets,
  onAddPriceWatch,
  onDeletePriceWatch,
  onTogglePriceWatch,
  onUpdateMarketPrice,
  onMarkAlertRead,
  onMarkAllAlertsRead,
  onDeleteAlert,
  onClearAllAlerts,
  onRunAlertCheck,
}: AlertsPageProps) {
  const [addWatchOpen, setAddWatchOpen] = useState(false)
  const [updatePriceOpen, setUpdatePriceOpen] = useState(false)
  const [selectedWatch, setSelectedWatch] = useState<PriceWatch | null>(null)
  const [newPrice, setNewPrice] = useState("")
  const [selectedTicketId, setSelectedTicketId] = useState("")
  const [initialMarketPrice, setInitialMarketPrice] = useState("")
  const [isChecking, setIsChecking] = useState(false)

  const unreadAlerts = priceAlerts.filter((a) => !a.isRead)
  const criticalCount = unreadAlerts.filter((a) => a.severity === "critical").length
  const warningCount = unreadAlerts.filter((a) => a.severity === "warning").length
  const infoCount = unreadAlerts.filter((a) => a.severity === "info").length

  // Get tickets that don't have a price watch yet and are not sold
  const unwatchedTickets = tickets.filter(
    (t) =>
      t.status !== "sold" &&
      !priceWatches.some((pw) => pw.ticketId === t.id)
  )

  const handleAddWatch = async () => {
    const ticket = tickets.find((t) => t.id === selectedTicketId)
    if (!ticket) return

    await onAddPriceWatch({
      ticketId: ticket.id,
      eventName: ticket.eventName,
      section: ticket.section,
      row: ticket.row,
      marketPrice: Number(initialMarketPrice) || 0,
      lastChecked: new Date().toISOString(),
      isActive: true,
    })

    setSelectedTicketId("")
    setInitialMarketPrice("")
    setAddWatchOpen(false)
  }

  const handleUpdatePrice = async () => {
    if (!selectedWatch) return
    await onUpdateMarketPrice(selectedWatch.id, Number(newPrice) || 0)
    setSelectedWatch(null)
    setNewPrice("")
    setUpdatePriceOpen(false)
  }

  const handleRunCheck = async () => {
    setIsChecking(true)
    await onRunAlertCheck()
    setIsChecking(false)
  }

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return <Badge variant="destructive" className="text-xs">Critical</Badge>
      case "warning":
        return <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/30 text-xs">Warning</Badge>
      case "info":
        return <Badge variant="secondary" className="text-xs">Info</Badge>
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Unread Alerts</p>
                <p className="text-2xl font-bold">{unreadAlerts.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <div>
                <p className="text-sm text-muted-foreground">Critical</p>
                <p className="text-2xl font-bold text-red-500">{criticalCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              <div>
                <p className="text-sm text-muted-foreground">Warnings</p>
                <p className="text-2xl font-bold text-yellow-500">{warningCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Active Watches</p>
                <p className="text-2xl font-bold">{priceWatches.filter((w) => w.isActive).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions Bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <Button size="sm" onClick={() => setAddWatchOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Price Watch
        </Button>
        <Button size="sm" variant="outline" onClick={handleRunCheck} disabled={isChecking}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isChecking ? "animate-spin" : ""}`} />
          {isChecking ? "Checking..." : "Run Alert Check"}
        </Button>
        {unreadAlerts.length > 0 && (
          <Button size="sm" variant="outline" onClick={onMarkAllAlertsRead}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Mark All Read
          </Button>
        )}
        {priceAlerts.length > 0 && (
          <Button size="sm" variant="ghost" onClick={onClearAllAlerts}>
            <Trash2 className="h-4 w-4 mr-2" />
            Clear All
          </Button>
        )}
      </div>

      {/* Active Alerts List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Active Alerts</CardTitle>
        </CardHeader>
        <CardContent>
          {priceAlerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <BellOff className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No alerts yet. Add price watches and run an alert check to get started.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {priceAlerts.map((alert) => {
                const config = alertTypeConfig[alert.type]
                const Icon = config.icon

                return (
                  <div
                    key={alert.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border ${
                      alert.isRead ? "opacity-60 bg-muted/20" : "bg-card"
                    }`}
                  >
                    <Icon className={`h-5 w-5 mt-0.5 ${config.color}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium">{config.label}</span>
                        {getSeverityBadge(alert.severity)}
                        {!alert.isRead && (
                          <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-500">
                            New
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm">{alert.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(alert.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {!alert.isRead && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onMarkAlertRead(alert.id)}
                          title="Mark as read"
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => onDeleteAlert(alert.id)}
                        title="Delete alert"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Price Watches Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Price Watches</CardTitle>
        </CardHeader>
        <CardContent>
          {priceWatches.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Eye className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No price watches set up. Add one to start tracking market prices.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {priceWatches.map((watch) => {
                const ticket = tickets.find((t) => t.id === watch.ticketId)
                const watchAlerts = priceAlerts.filter(
                  (a) => a.priceWatchId === watch.id && !a.isRead
                )

                return (
                  <div
                    key={watch.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border ${
                      watch.isActive ? "bg-card" : "opacity-50 bg-muted/20"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">
                          {watch.eventName}
                        </span>
                        {watch.section && (
                          <span className="text-xs text-muted-foreground">
                            Sec {watch.section}{watch.row ? `, Row ${watch.row}` : ""}
                          </span>
                        )}
                        {watchAlerts.length > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {watchAlerts.length} alert{watchAlerts.length > 1 ? "s" : ""}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          Market: ${watch.marketPrice}
                        </span>
                        {ticket && (
                          <span>
                            Listed: ${ticket.listingPrice}
                          </span>
                        )}
                        <span>
                          Last checked: {watch.lastChecked ? new Date(watch.lastChecked).toLocaleDateString() : "Never"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs"
                        onClick={() => {
                          setSelectedWatch(watch)
                          setNewPrice(String(watch.marketPrice))
                          setUpdatePriceOpen(true)
                        }}
                      >
                        Update Price
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => onTogglePriceWatch(watch.id, !watch.isActive)}
                        title={watch.isActive ? "Pause" : "Resume"}
                      >
                        {watch.isActive ? (
                          <BellOff className="h-4 w-4" />
                        ) : (
                          <Bell className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => onDeletePriceWatch(watch.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Price Watch Dialog */}
      <Dialog open={addWatchOpen} onOpenChange={setAddWatchOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Price Watch</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Select Ticket</Label>
              <select
                className="w-full mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={selectedTicketId}
                onChange={(e) => setSelectedTicketId(e.target.value)}
              >
                <option value="">Choose a ticket...</option>
                {unwatchedTickets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.eventName} - Sec {t.section}, Row {t.row}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="marketPrice">Current Market Price ($)</Label>
              <Input
                id="marketPrice"
                type="number"
                placeholder="0"
                value={initialMarketPrice}
                onChange={(e) => setInitialMarketPrice(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddWatchOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddWatch} disabled={!selectedTicketId}>
              Add Watch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Market Price Dialog */}
      <Dialog open={updatePriceOpen} onOpenChange={setUpdatePriceOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Market Price</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedWatch && (
              <p className="text-sm text-muted-foreground">
                Updating market price for <strong>{selectedWatch.eventName}</strong>
                {selectedWatch.section && ` - Sec ${selectedWatch.section}`}
              </p>
            )}
            <div>
              <Label htmlFor="newPrice">New Market Price ($)</Label>
              <Input
                id="newPrice"
                type="number"
                placeholder="0"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUpdatePriceOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdatePrice}>
              Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
