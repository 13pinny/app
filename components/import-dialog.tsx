"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle } from "lucide-react"
import type { Ticket } from "@/lib/types"
import { createEmptyTicket } from "@/lib/tickets"

interface ImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (tickets: Omit<Ticket, "id" | "createdAt" | "updatedAt">[]) => void
}

function normalizePlatform(platform: string): string {
  const p = platform.toLowerCase().trim()
  if (p.includes("viagogo") || p === "via") return "ViaGogo"
  if (p.includes("jjt")) return "JJT"
  if (p.includes("diamond")) return "Diamond Tickets"
  if (p.includes("listed") || p.includes("ez")) return "Listed"
  return platform || "Other"
}

export function ImportDialog({ open, onOpenChange, onImport }: ImportDialogProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [parseResult, setParseResult] = useState<{
    tickets: Omit<Ticket, "id" | "createdAt" | "updatedAt">[]
    eventCount: number
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const parseCSV = (text: string) => {
    const lines = text.trim().split("\n")
    if (lines.length < 2) {
      throw new Error("File must have at least 2 rows")
    }

    // Parse CSV properly handling commas inside quotes
    const parseCSVLine = (line: string): string[] => {
      const result: string[] = []
      let current = ""
      let inQuotes = false

      for (let i = 0; i < line.length; i++) {
        const char = line[i]
        if (char === '"') {
          inQuotes = !inQuotes
        } else if (char === "," && !inQuotes) {
          result.push(current.trim())
          current = ""
        } else {
          current += char
        }
      }
      result.push(current.trim())
      return result
    }

    const tickets: Omit<Ticket, "id" | "createdAt" | "updatedAt">[] = []
    let currentEvent = ""
    const events = new Set<string>()

    for (let i = 0; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]).map((v) => v.replace(/"/g, "").trim())

      // Skip completely empty rows
      if (values.every((v) => !v)) continue

      const colB = values[1] || "" // Column B - section/row info OR event name
      const colC = values[2] || "" // Column C - seats
      const colD = values[3] || "" // Column D - quantity (#)
      const colE = values[4] || "" // Column E - sold count
      const colF = values[5] || "" // Column F - individual cost
      const colG = values[6] || "" // Column G - total cost
      const colH = values[7] || "" // Column H - via platform
      const colI = values[8] || "" // Column I - sold for
      const colJ = values[9] || "" // Column J - profit
      const colK = values[10] || "" // Column K - profit %
      const colL = values[11] || "" // Column L - cc used

      // Event row detection: "12/10-NEXT JLM" format - has date pattern but no quantity data
      const isEventRow = /^\d{1,2}\/\d{1,2}/.test(colB) && !colD && !colG

      if (isEventRow) {
        currentEvent = colB
        events.add(currentEvent)
        continue
      }

      // Skip header rows, summary rows
      const colBLower = colB.toLowerCase()
      if (
        !colB ||
        colBLower === "seats" ||
        colBLower === "name" ||
        colBLower.includes("left") ||
        colBLower.includes("total") ||
        colBLower === "kupat" ||
        colBLower === "via"
      ) {
        continue
      }

      // Check if this looks like a ticket row (has section/row pattern or has quantity)
      const hasRowPattern = /row\s*\d+/i.test(colB) || /^(lower|upper|vip|floor|ga)/i.test(colB)
      const hasQuantity = colD && !isNaN(Number.parseInt(colD))

      if (!hasRowPattern && !hasQuantity) continue

      // Parse section and row from combined format "Lower 5, Row 22" or "VIP H-Row 5"
      let section = ""
      let row = ""
      const sectionMatch = colB.match(/^([^,-]+)[,-]?\s*Row\s*(\d+)/i)
      if (sectionMatch) {
        section = sectionMatch[1].trim()
        row = sectionMatch[2]
      } else {
        section = colB
      }

      const ticket = createEmptyTicket()
      ticket.eventName = currentEvent
      ticket.section = section
      ticket.row = row
      ticket.seatNumbers = colC
      ticket.quantity = Number.parseInt(colD || "1") || 1
      const soldQty = Number.parseInt(colE || "0") || 0
      ticket.costPerTicket = Number.parseFloat(colF.replace(/[$,]/g, "")) || 0
      ticket.totalPurchaseCost = Number.parseFloat(colG.replace(/[$,]/g, "")) || 0
      ticket.listingPlatform = normalizePlatform(colH)
      ticket.soldPrice = Number.parseFloat(colI.replace(/[$,]/g, "")) || 0

      // Profit from column J - can be negative for losses
      const profitValue = Number.parseFloat(colJ.replace(/[$,]/g, "")) || 0

      // CC/account info from column L
      if (colL) {
        const dashIndex = colL.lastIndexOf("-")
        if (dashIndex > 0) {
          ticket.purchaseAccount = colL.substring(0, dashIndex).trim()
          ticket.creditCard = colL.substring(dashIndex + 1).trim()
        } else {
          ticket.purchaseAccount = colL
        }
      }

      // Determine status
      ticket.soldCount = soldQty
      ticket.sales = []

      if (soldQty > 0 && soldQty >= ticket.quantity) {
        ticket.status = "sold"
        // Create a sale record for the import
        if (ticket.soldPrice > 0) {
          ticket.sales = [
            {
              id: crypto.randomUUID(),
              quantity: soldQty,
              salePrice: ticket.soldPrice,
              platform: ticket.listingPlatform || "Other",
              saleDate: new Date().toISOString().split("T")[0],
              createdAt: new Date().toISOString(),
            },
          ]
        }
      } else if (soldQty > 0) {
        ticket.status = "partial"
        // Create a sale record for partial sale
        if (ticket.soldPrice > 0) {
          ticket.sales = [
            {
              id: crypto.randomUUID(),
              quantity: soldQty,
              salePrice: ticket.soldPrice,
              platform: ticket.listingPlatform || "Other",
              saleDate: new Date().toISOString().split("T")[0],
              createdAt: new Date().toISOString(),
            },
          ]
        }
      } else if (ticket.listingPlatform && ticket.listingPlatform !== "Other") {
        ticket.status = "listed"
      } else {
        ticket.status = "held"
      }

      // Handle loss events - negative profit with no sold price means loss
      if (profitValue < 0 && ticket.soldPrice === 0) {
        ticket.soldPrice = ticket.totalPurchaseCost + profitValue // actual return = cost + negative profit
        ticket.status = "sold"
        ticket.soldCount = ticket.quantity
        ticket.sales = [
          {
            id: crypto.randomUUID(),
            quantity: ticket.quantity,
            salePrice: ticket.soldPrice,
            platform: ticket.listingPlatform || "Other",
            saleDate: new Date().toISOString().split("T")[0],
            createdAt: new Date().toISOString(),
          },
        ]
      }

      // Calculate cost per ticket if we have total but not individual
      if (ticket.totalPurchaseCost > 0 && ticket.costPerTicket === 0 && ticket.quantity > 0) {
        ticket.costPerTicket = ticket.totalPurchaseCost / ticket.quantity
      }

      // Calculate total if we have individual but not total
      if (ticket.costPerTicket > 0 && ticket.totalPurchaseCost === 0) {
        ticket.totalPurchaseCost = ticket.costPerTicket * ticket.quantity
      }

      // Only add if we have meaningful data
      if (ticket.section || ticket.eventName) {
        tickets.push(ticket)
      }
    }

    return { tickets, eventCount: events.size }
  }

  const handleFile = useCallback((file: File) => {
    setError(null)
    setParseResult(null)

    if (!file.name.endsWith(".csv")) {
      setError("Please upload a CSV file")
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string
        const result = parseCSV(text)
        if (result.tickets.length === 0) {
          throw new Error(
            "No valid tickets found in the file. Make sure your CSV has event rows (like '12/10-NEXT JLM') followed by ticket data rows.",
          )
        }
        setParseResult(result)
      } catch (err: any) {
        setError(err.message || "Failed to parse file")
      }
    }
    reader.readAsText(file)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile],
  )

  const handleImport = () => {
    if (parseResult) {
      onImport(parseResult.tickets)
      setParseResult(null)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Import Tickets from CSV</DialogTitle>
          <DialogDescription>
            Upload your spreadsheet to import tickets. Your format with event headers will be auto-detected.
          </DialogDescription>
        </DialogHeader>

        {!parseResult ? (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragging ? "border-primary bg-primary/5" : "border-border"
            }`}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <FileSpreadsheet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">Drag and drop your CSV file here, or</p>
            <label>
              <Button variant="outline" asChild>
                <span>
                  <Upload className="h-4 w-4 mr-2" />
                  Browse Files
                </span>
              </Button>
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFile(file)
                }}
              />
            </label>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-green-500">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">{parseResult.tickets.length} tickets ready to import</span>
            </div>

            <div className="text-sm text-muted-foreground">Found {parseResult.eventCount} events</div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setParseResult(null)}>
                Cancel
              </Button>
              <Button onClick={handleImport}>Import {parseResult.tickets.length} Tickets</Button>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
