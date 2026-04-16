"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RefreshCw, Check, X, Edit2, Mail, AlertCircle } from "lucide-react"
import type { PendingTicket, Ticket } from "@/lib/types"
import { PURCHASE_PLATFORMS, LISTING_PLATFORMS, SECONDARY_PURCHASE_PLATFORMS, DEFAULT_PURCHASE_ACCOUNTS } from "@/lib/types"
import { Checkbox } from "@/components/ui/checkbox"

interface PendingInventoryPageProps {
  pendingTickets: PendingTicket[]
  onApprove: (id: string, ticketData: Omit<Ticket, "id" | "createdAt" | "updatedAt">) => Promise<void>
  onReject: (id: string) => Promise<void>
  onRefresh: () => Promise<void>
  isConfigured: boolean
}

export function PendingInventoryPage({
  pendingTickets,
  onApprove,
  onReject,
  onRefresh,
  isConfigured,
}: PendingInventoryPageProps) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [editingTicket, setEditingTicket] = useState<PendingTicket | null>(null)
  const [editForm, setEditForm] = useState({
    eventName: "",
    eventDate: "",
    venue: "",
    city: "",
    section: "",
    row: "",
    seatNumbers: "",
    quantity: 1,
    costPerTicket: 0,
    totalCost: 0,
    purchasePlatform: "Ticketmaster",
    purchaseAccount: "",
    creditCard: "",
    isSecondaryPurchase: false,
    secondaryPlatform: "",
    listingPlatform: "",
    listingPrice: 0,
    notes: "",
  })

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await onRefresh()
    } finally {
      setIsRefreshing(false)
    }
  }

  const openEditDialog = (ticket: PendingTicket) => {
    setEditingTicket(ticket)
    // Detect purchase platform from email source
    const detectedPlatform = ticket.emailSubject?.toLowerCase().includes("axs") ? "AXS" : "Ticketmaster"
    setEditForm({
      eventName: ticket.eventName,
      eventDate: ticket.eventDate ? ticket.eventDate.split("T")[0] : "",
      venue: ticket.venue,
      city: ticket.city,
      section: ticket.section,
      row: ticket.row,
      seatNumbers: ticket.seatNumbers,
      quantity: ticket.quantity,
      costPerTicket: ticket.costPerTicket,
      totalCost: ticket.totalCost,
      purchasePlatform: detectedPlatform,
      purchaseAccount: "",
      creditCard: "",
      isSecondaryPurchase: false,
      secondaryPlatform: "",
      listingPlatform: "",
      listingPrice: 0,
      notes: "",
    })
  }

  const handleApprove = async () => {
    if (!editingTicket) return

    const ticketData: Omit<Ticket, "id" | "createdAt" | "updatedAt"> = {
      eventName: editForm.eventName,
      eventDate: editForm.eventDate,
      venue: editForm.venue,
      city: editForm.city,
      country: "US",
      section: editForm.section,
      row: editForm.row,
      seatNumbers: editForm.seatNumbers,
      quantity: editForm.quantity,
      purchasePlatform: editForm.purchasePlatform,
      purchaseAccount: editForm.purchaseAccount,
      creditCard: editForm.creditCard,
      purchaseDate: editingTicket.purchaseDate,
      costPerTicket: editForm.costPerTicket,
      totalPurchaseCost: editForm.totalCost,
      isSecondaryPurchase: editForm.isSecondaryPurchase,
      secondaryPlatform: editForm.isSecondaryPurchase ? editForm.secondaryPlatform : "",
      listingPlatform: editForm.listingPlatform,
      listingPrice: editForm.listingPrice,
      soldPrice: 0,
      saleDate: "",
      sellerFees: 0,
      status: editForm.listingPlatform ? "listed" : "not_listed",
      notes: editForm.notes ? `${editForm.notes}\nImported from email. Confirmation #${editingTicket.confirmationNumber}` : `Imported from email. Confirmation #${editingTicket.confirmationNumber}`,
      sales: [],
      soldCount: 0,
    }

    await onApprove(editingTicket.id, ticketData)
    setEditingTicket(null)
  }

  const handleReject = async (id: string) => {
    if (confirm("Are you sure you want to reject this ticket? It will be marked as rejected and hidden.")) {
      await onReject(id)
    }
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A"
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    } catch {
      return dateStr
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  if (!isConfigured) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-500" />
              Gmail Integration Not Configured
            </CardTitle>
            <CardDescription>
              To use the email import feature, you need to set up Google OAuth credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-medium mb-2">Setup Instructions:</h4>
              <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                <li>Go to the Google Cloud Console and create a new project</li>
                <li>Enable the Gmail API for your project</li>
                <li>Create OAuth 2.0 credentials (Web application type)</li>
                <li>Add the following environment variables to your Vercel project:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li><code className="bg-background px-1 rounded">GOOGLE_CLIENT_ID</code></li>
                    <li><code className="bg-background px-1 rounded">GOOGLE_CLIENT_SECRET</code></li>
                    <li><code className="bg-background px-1 rounded">GOOGLE_REFRESH_TOKEN</code></li>
                  </ul>
                </li>
                <li>Generate a refresh token using the OAuth playground</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Pending Inventory</h1>
          <p className="text-muted-foreground">
            Review and approve tickets imported from Ticketmaster emails
          </p>
        </div>
        <Button onClick={handleRefresh} disabled={isRefreshing}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
          Check for New Emails
        </Button>
      </div>

      {pendingTickets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Mail className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Pending Tickets</h3>
            <p className="text-muted-foreground text-center max-w-md">
              When you receive Ticketmaster confirmation emails, they will appear here for review.
              Click the button above to manually check for new emails.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Pending Tickets ({pendingTickets.length})</CardTitle>
            <CardDescription>
              Review the parsed ticket information and approve or edit before adding to inventory
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Venue</TableHead>
                  <TableHead>Section/Row</TableHead>
                  <TableHead>Seats</TableHead>
                  <TableHead>Total Cost</TableHead>
                  <TableHead>Imported</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingTickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {ticket.eventName || "Unknown Event"}
                    </TableCell>
                    <TableCell>{formatDate(ticket.eventDate)}</TableCell>
                    <TableCell className="max-w-[150px] truncate">
                      {ticket.venue || "Unknown Venue"}
                    </TableCell>
                    <TableCell>
                      {ticket.section && ticket.row
                        ? `${ticket.section} / ${ticket.row}`
                        : ticket.section || ticket.row || "N/A"}
                    </TableCell>
                    <TableCell>
                      {ticket.seatNumbers || "N/A"} ({ticket.quantity})
                    </TableCell>
                    <TableCell>{formatCurrency(ticket.totalCost)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {formatDate(ticket.createdAt)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(ticket)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleReject(ticket.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Edit/Approve Dialog */}
      <Dialog open={!!editingTicket} onOpenChange={() => setEditingTicket(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review & Approve Ticket</DialogTitle>
            <DialogDescription>
              Edit the parsed information if needed, then approve to add to inventory.
              {editingTicket?.confirmationNumber && (
                <span className="block mt-1">
                  Confirmation #: {editingTicket.confirmationNumber}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 py-4">
            {/* Event Details Section */}
            <div className="col-span-2 border-b pb-2 mb-2">
              <h4 className="font-medium text-sm text-muted-foreground">Event Details</h4>
            </div>
            
            <div className="col-span-2 space-y-2">
              <Label>Event Name</Label>
              <Input
                value={editForm.eventName}
                onChange={(e) => setEditForm({ ...editForm, eventName: e.target.value })}
                placeholder="Event name"
              />
            </div>

            <div className="space-y-2">
              <Label>Event Date</Label>
              <Input
                type="date"
                value={editForm.eventDate}
                onChange={(e) => setEditForm({ ...editForm, eventDate: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Venue</Label>
              <Input
                value={editForm.venue}
                onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
                placeholder="Venue name"
              />
            </div>

            <div className="space-y-2">
              <Label>City</Label>
              <Input
                value={editForm.city}
                onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                placeholder="City"
              />
            </div>

            <div className="space-y-2">
              <Label>Section</Label>
              <Input
                value={editForm.section}
                onChange={(e) => setEditForm({ ...editForm, section: e.target.value })}
                placeholder="Section"
              />
            </div>

            <div className="space-y-2">
              <Label>Row</Label>
              <Input
                value={editForm.row}
                onChange={(e) => setEditForm({ ...editForm, row: e.target.value })}
                placeholder="Row"
              />
            </div>

            <div className="space-y-2">
              <Label>Seat Numbers</Label>
              <Input
                value={editForm.seatNumbers}
                onChange={(e) => setEditForm({ ...editForm, seatNumbers: e.target.value })}
                placeholder="e.g., 1-4"
              />
            </div>

            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
                type="number"
                value={editForm.quantity}
                onChange={(e) => setEditForm({ ...editForm, quantity: parseInt(e.target.value) || 1 })}
                min={1}
              />
            </div>

            {/* Purchase Details Section */}
            <div className="col-span-2 border-b pb-2 mb-2 mt-4">
              <h4 className="font-medium text-sm text-muted-foreground">Purchase Details</h4>
            </div>

            <div className="space-y-2">
              <Label>Purchase Platform</Label>
              <Select
                value={editForm.purchasePlatform}
                onValueChange={(value) => setEditForm({ ...editForm, purchasePlatform: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select platform" />
                </SelectTrigger>
                <SelectContent>
                  {PURCHASE_PLATFORMS.map((platform) => (
                    <SelectItem key={platform} value={platform}>
                      {platform}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Purchase Account</Label>
              <Select
                value={editForm.purchaseAccount}
                onValueChange={(value) => setEditForm({ ...editForm, purchaseAccount: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {DEFAULT_PURCHASE_ACCOUNTS.map((account) => (
                    <SelectItem key={account} value={account}>
                      {account}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Credit Card</Label>
              <Input
                value={editForm.creditCard}
                onChange={(e) => setEditForm({ ...editForm, creditCard: e.target.value })}
                placeholder="Credit card used"
              />
            </div>

            <div className="space-y-2">
              <Label>Cost Per Ticket</Label>
              <Input
                type="number"
                step="0.01"
                value={editForm.costPerTicket}
                onChange={(e) => {
                  const cost = parseFloat(e.target.value) || 0
                  setEditForm({
                    ...editForm,
                    costPerTicket: cost,
                    totalCost: cost * editForm.quantity,
                  })
                }}
              />
            </div>

            <div className="space-y-2">
              <Label>Total Cost</Label>
              <Input
                type="number"
                step="0.01"
                value={editForm.totalCost}
                onChange={(e) => {
                  const total = parseFloat(e.target.value) || 0
                  setEditForm({
                    ...editForm,
                    totalCost: total,
                    costPerTicket: editForm.quantity > 0 ? total / editForm.quantity : 0,
                  })
                }}
              />
            </div>

            <div className="col-span-2 flex items-center space-x-2 mt-2">
              <Checkbox
                id="secondary-purchase"
                checked={editForm.isSecondaryPurchase}
                onCheckedChange={(checked) => setEditForm({ ...editForm, isSecondaryPurchase: !!checked })}
              />
              <Label htmlFor="secondary-purchase" className="text-sm font-normal cursor-pointer">
                This is a secondary market purchase
              </Label>
            </div>

            {editForm.isSecondaryPurchase && (
              <div className="col-span-2 space-y-2">
                <Label>Secondary Platform</Label>
                <Select
                  value={editForm.secondaryPlatform}
                  onValueChange={(value) => setEditForm({ ...editForm, secondaryPlatform: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select secondary platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {SECONDARY_PURCHASE_PLATFORMS.map((platform) => (
                      <SelectItem key={platform} value={platform}>
                        {platform}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Listing Details Section */}
            <div className="col-span-2 border-b pb-2 mb-2 mt-4">
              <h4 className="font-medium text-sm text-muted-foreground">Listing Details (Optional)</h4>
            </div>

            <div className="space-y-2">
              <Label>Where is it Listed?</Label>
              <Select
                value={editForm.listingPlatform}
                onValueChange={(value) => setEditForm({ ...editForm, listingPlatform: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Not listed yet" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Not listed yet</SelectItem>
                  {LISTING_PLATFORMS.map((platform) => (
                    <SelectItem key={platform} value={platform}>
                      {platform}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Listing Price</Label>
              <Input
                type="number"
                step="0.01"
                value={editForm.listingPrice || ""}
                onChange={(e) => setEditForm({ ...editForm, listingPrice: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
              />
            </div>

            {/* Notes Section */}
            <div className="col-span-2 space-y-2 mt-4">
              <Label>Notes</Label>
              <Input
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                placeholder="Additional notes..."
              />
            </div>
          </div>

          {editingTicket?.rawEmailSnippet && (
            <div className="bg-muted p-3 rounded-lg text-sm text-muted-foreground">
              <strong>Email Snippet:</strong>
              <p className="mt-1">{editingTicket.rawEmailSnippet}</p>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingTicket(null)}>
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={!editForm.eventName}>
              <Check className="h-4 w-4 mr-2" />
              Approve & Add to Inventory
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
