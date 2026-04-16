"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { Plus, Trash2, Search } from "lucide-react"
import { format } from "date-fns"
import {
  PURCHASE_PLATFORMS,
  LISTING_PLATFORMS,
  SECONDARY_PURCHASE_PLATFORMS,
  STATUS_OPTIONS,
  FEE_OPTIONS,
  COUNTRY_OPTIONS,
  getCurrencyForCountry,
  type Ticket,
  type TicketBatch,
  type TicketStatus,
  type Sale,
} from "@/lib/types"
import { createEmptyTicket } from "@/lib/tickets"

interface ExistingEvent {
  eventName: string
  eventDate: string
  venue: string
  city: string
}

interface TicketFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  ticket?: Ticket | null
  onSubmit: (ticket: Omit<Ticket, "id" | "createdAt" | "updatedAt">) => Promise<void>
  onSubmitBatches: (tickets: Omit<Ticket, "id" | "createdAt" | "updatedAt">[]) => Promise<void>
  purchaseAccounts: string[]
  creditCards: string[]
  venues: string[]
  cities: string[]
  existingEvents: ExistingEvent[]
  venueToCityMap: Map<string, string> // Added venueToCityMap
  onCancel: () => void // Added onCancel prop
}

type SeatPattern = "consecutive" | "odd" | "even" | "manual"

const selectAllOnFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
  e.target.select()
}

export function TicketForm({
  open,
  onOpenChange,
  ticket,
  onSubmit,
  onSubmitBatches,
  purchaseAccounts,
  creditCards,
  venues = [],
  cities = [],
  existingEvents = [],
  venueToCityMap, // Destructure venueToCityMap
  onCancel, // Destructure onCancel
}: TicketFormProps) {
  const [mode, setMode] = useState<"single" | "batch">("single")
  // CHANGE: Add state for showing custom account input
  const [showCustomAccount, setShowCustomAccount] = useState(false)
  const [customAccount, setCustomAccount] = useState("")
  const [formData, setFormData] = useState<Omit<Ticket, "id" | "createdAt" | "updatedAt">>(
    ticket || createEmptyTicket(),
  )
  const [seatPattern, setSeatPattern] = useState<SeatPattern>("consecutive")
  const [lowSeatNumber, setLowSeatNumber] = useState<number | "">("")
  const [manualSeats, setManualSeats] = useState("")
  const [customPlatform, setCustomPlatform] = useState("")
  const [isSecondaryPurchase, setIsSecondaryPurchase] = useState(false)
  const [secondaryPlatform, setSecondaryPlatform] = useState("")
  const [customSecondaryPlatform, setCustomSecondaryPlatform] = useState("")

  const [showVenueSuggestions, setShowVenueSuggestions] = useState(false)
  const [showCitySuggestions, setShowCitySuggestions] = useState(false)
  const [eventSearch, setEventSearch] = useState("")
  const [showEventSuggestions, setShowEventSuggestions] = useState(false)
  const [batchEventSearch, setBatchEventSearch] = useState("")
  const [showBatchEventSuggestions, setShowBatchEventSuggestions] = useState(false)

  // Batch mode state
  const [batchEventName, setBatchEventName] = useState("")
  const [batchEventDateStr, setBatchEventDateStr] = useState("")
  const [batchVenue, setBatchVenue] = useState("")
  const [batchCity, setBatchCity] = useState("")
  const [batchCountry, setBatchCountry] = useState("US") // Add batchCountry state with default US
  const [batchPurchasePlatform, setBatchPurchasePlatform] = useState("")
  const [batchPurchaseDate, setBatchPurchaseDate] = useState("")
  const [batchCustomPlatform, setBatchCustomPlatform] = useState("")
  const [batchSeatPattern, setBatchSeatPattern] = useState<SeatPattern>("consecutive")
  const [showBatchVenueSuggestions, setShowBatchVenueSuggestions] = useState(false)
  const [showBatchCitySuggestions, setShowBatchCitySuggestions] = useState(false)

  // Change: Initialize batchSeatPatterns with empty object
  const [batchSeatPatterns, setBatchSeatPatterns] = useState<Record<string, SeatPattern>>({})
  // CHANGE: Add state to track which cost field was last edited
  const [lastCostField, setLastCostField] = useState<"perTicket" | "total">("perTicket")
  const [batchLastCostField, setBatchLastCostField] = useState<Record<string, "perTicket" | "total">>({})

  const [customStatus, setCustomStatus] = useState("")
  const [showCustomStatus, setShowCustomStatus] = useState(false)

  const [showSaleDetails, setShowSaleDetails] = useState(false)
  const [salePlatform, setSalePlatform] = useState("")
  const [salePrice, setSalePrice] = useState(0)
  const [saleQuantity, setSaleQuantity] = useState(1)
  // </CHANGE>
  const [saleFeePercent, setSaleFeePercent] = useState("0")
  const [customFeePercent, setCustomFeePercent] = useState("")
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split("T")[0])

  const [showQuickDateButtons, setShowQuickDateButtons] = useState(true)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + Enter to submit form
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault()
        const form = document.querySelector("form") as HTMLFormElement
        if (form) form.requestSubmit()
      }

      // Ctrl/Cmd + D to duplicate last event (if exists)
      if ((e.ctrlKey || e.metaKey) && e.key === "d" && existingEvents.length > 0) {
        e.preventDefault()
        const lastEvent = existingEvents[0]
        selectEvent(lastEvent)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [existingEvents])

  const setQuickDate = (daysFromNow: number) => {
    const date = new Date()
    date.setDate(date.getDate() + daysFromNow)
    // Convert Date object to string in 'YYYY-MM-DDTHH:MM' format for datetime-local input
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, "0")
    const day = date.getDate().toString().padStart(2, "0")
    const hours = date.getHours().toString().padStart(2, "0")
    const minutes = date.getMinutes().toString().padStart(2, "0")
    updateField("eventDate", `${year}-${month}-${day}T${hours}:${minutes}`)
  }

  const setBatchQuickDate = (daysFromNow: number) => {
    const date = new Date()
    date.setDate(date.getDate() + daysFromNow)
    const month = (date.getMonth() + 1).toString().padStart(2, "0")
    const day = date.getDate().toString().padStart(2, "0")
    const year = date.getFullYear()
    setBatchEventDateStr(`${month}/${day}/${year}`)
  }
  // </CHANGE>

  const [batches, setBatches] = useState<(TicketBatch & { lowSeatNumber: number | ""; manualSeats: string })[]>([
    {
      id: crypto.randomUUID(),
      purchaseAccount: "",
      creditCard: "",
      costPerTicket: 0,
      quantity: 1,
      section: "",
      row: "",
      seatNumbers: "",
      lowSeatNumber: "",
      manualSeats: "",
    },
  ])

  const resetForm = () => {
    setFormData(createEmptyTicket())
    setSeatPattern("consecutive")
    setLowSeatNumber("")
    setManualSeats("")
    setCustomPlatform("")
    setIsSecondaryPurchase(false)
    setSecondaryPlatform("")
    setCustomSecondaryPlatform("")
    setMode("single")
    setBatches([
      {
        id: crypto.randomUUID(),
        purchaseAccount: "",
        creditCard: "",
        costPerTicket: 0,
        quantity: 1,
        section: "",
        row: "",
        seatNumbers: "",
        lowSeatNumber: "",
        manualSeats: "",
      },
    ])
    setBatchEventName("")
    setBatchEventDateStr("")
    setBatchVenue("")
    setBatchCity("")
    setBatchCountry("US") // Reset batchCountry to default
    setBatchPurchasePlatform("")
    setBatchPurchaseDate("")
    setBatchCustomPlatform("")
    setBatchSeatPattern("consecutive")
    setEventSearch("")
    setShowEventSuggestions(false)
    setBatchEventSearch("")
    setShowBatchEventSuggestions(false)
    // Change: Reset batch-specific states
    setBatchSeatPatterns({})
    setBatchLastCostField({})
    // Reset custom status states
    setCustomStatus("")
    setShowCustomStatus(false)
    // CHANGE: Reset custom account state
    setShowCustomAccount(false)
    setCustomAccount("")
    // CHANGE: Reset sale details states
    setShowSaleDetails(false)
    setSalePlatform("")
    setSalePrice(0)
    setSaleQuantity(1)
    // </CHANGE>
    setSaleFeePercent("0")
    setCustomFeePercent("")
    setSaleDate(new Date().toISOString().split("T")[0])
  }

  useEffect(() => {
    if (!open) {
      resetForm()
    } else if (ticket) {
      setFormData({
        eventName: ticket.eventName,
        eventDate: ticket.eventDate,
        venue: ticket.venue,
        city: ticket.city,
        country: ticket.country || "US", // Add country to formData with default
        section: ticket.section,
        row: ticket.row,
        seatNumbers: ticket.seatNumbers,
        quantity: ticket.quantity,
        purchasePlatform: ticket.purchasePlatform,
        purchaseAccount: ticket.purchaseAccount,
        creditCard: ticket.creditCard,
        purchaseDate: ticket.purchaseDate,
        costPerTicket: ticket.costPerTicket,
        totalPurchaseCost: ticket.totalPurchaseCost,
        isSecondaryPurchase: ticket.isSecondaryPurchase,
        secondaryPlatform: ticket.secondaryPlatform,
        listingPlatform: ticket.listingPlatform,
        listingPrice: ticket.listingPrice,
        soldPrice: ticket.soldPrice,
        saleDate: ticket.saleDate,
        sellerFees: ticket.sellerFees,
        status: ticket.status,
        notes: ticket.notes,
      })
      setLowSeatNumber(ticket.seatNumbers ? Number.parseInt(ticket.seatNumbers.split("-")[0]) : "")
      setSeatPattern("consecutive")
      setMode("single")
      // Load secondary purchase data if present
      setIsSecondaryPurchase(ticket.isSecondaryPurchase || false)
      setSecondaryPlatform(ticket.secondaryPlatform || "")
      if (ticket.secondaryPlatform && !SECONDARY_PURCHASE_PLATFORMS.includes(ticket.secondaryPlatform)) {
        setCustomSecondaryPlatform(ticket.secondaryPlatform)
        setSecondaryPlatform("Other")
      }
      // If ticket status is not in STATUS_OPTIONS, set customStatus and showCustomStatus
      if (ticket.status && !STATUS_OPTIONS.some((option) => option.value === ticket.status)) {
        setCustomStatus(ticket.status)
        setShowCustomStatus(true)
      } else {
        setCustomStatus("")
        setShowCustomStatus(false)
      }
      // CHANGE: Handle pre-existing custom account if present
      if (ticket.purchaseAccount && !purchaseAccounts.includes(ticket.purchaseAccount)) {
        setCustomAccount(ticket.purchaseAccount)
        setShowCustomAccount(true)
      } else {
        setCustomAccount("")
        setShowCustomAccount(false)
      }
      // CHANGE: Initialize sale details if ticket is already sold
      if (ticket.status === "sold") {
        setShowSaleDetails(true)
        setSalePlatform(ticket.listingPlatform || "")
        setSalePrice(ticket.soldPrice || 0)
        setSaleQuantity(ticket.soldCount || ticket.quantity || 1)
        // </CHANGE>
        // Find the fee percentage if it matches any of the FEE_OPTIONS
        const matchingFee = FEE_OPTIONS.find((fee) => fee.value.toString() === ticket.sellerFees?.toString())
        if (matchingFee) {
          setSaleFeePercent(matchingFee.value.toString())
        } else if (ticket.sellerFees) {
          setSaleFeePercent("custom")
          setCustomFeePercent(ticket.sellerFees.toString())
        } else {
          setSaleFeePercent("0")
        }
        setSaleDate(ticket.saleDate || new Date().toISOString().split("T")[0])
      } else {
        setShowSaleDetails(false)
      }
    }
  }, [open, ticket])

  const ensureDefaultTime = (dateValue: string): string => {
    if (!dateValue) return ""
    if (dateValue.length === 10) {
      return `${dateValue}T20:30`
    }
    return dateValue
  }

  const handleStatusChange = (value: string) => {
    const selectedOption = STATUS_OPTIONS.find((option) => option.value === value)

    if (value === "sold") {
      setShowSaleDetails(true)
      setShowCustomStatus(false)
      setCustomStatus("")
      updateField("status", "sold" as TicketStatus)
    } else if (selectedOption && selectedOption.label === "Other") {
      setShowSaleDetails(false)
      setShowCustomStatus(true)
      setCustomStatus("")
      updateField("status", "other" as TicketStatus)
    } else if (selectedOption) {
      setShowSaleDetails(false)
      setShowCustomStatus(false)
      setCustomStatus("")
      updateField("status", value as TicketStatus)
    } else {
      // Handle cases where the value might not be in STATUS_OPTIONS (e.g., initial load or unexpected value)
      // This part might need adjustment based on how initial ticket status is handled
      setShowSaleDetails(false)
      setShowCustomStatus(true) // Assume it's a custom status
      setCustomStatus(value)
      updateField("status", value as TicketStatus)
    }
  }

  const handleSalePlatformChange = (platform: string) => {
    setSalePlatform(platform)
    if (platform === "Diamond Tickets") {
      setSaleFeePercent("5")
    } else if (platform === "Listed") {
      setSaleFeePercent("8")
    } else if (platform === "Stubhub") {
      // Added Stubhub example
      setSaleFeePercent("10")
    } else {
      setSaleFeePercent("custom") // Default to custom for other platforms
    }
  }

  const calculateNetSale = () => {
    const feePercent =
      saleFeePercent === "custom" ? Number.parseFloat(customFeePercent) || 0 : Number.parseFloat(saleFeePercent) || 0
    const feeAmount = (salePrice * feePercent) / 100
    return salePrice - feeAmount
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log("[v0] handleSubmit called, mode:", mode)

    if (mode === "single") {
      const saleData: Sale[] =
        showSaleDetails && salePrice > 0
          ? [
              {
                id: crypto.randomUUID(),
                quantity: saleQuantity,
                salePrice: calculateNetSale(),
                platform: salePlatform,
                saleDate: saleDate,
                createdAt: new Date().toISOString(),
              },
            ]
          : []

      let finalStatus = showCustomStatus ? customStatus : formData.status
      if (showSaleDetails && saleQuantity > 0) {
        if (saleQuantity >= formData.quantity) {
          finalStatus = "sold"
        } else {
          finalStatus = "partial"
        }
      }
      // </CHANGE>

      const submitData = {
        ...formData,
        eventDate: ensureDefaultTime(formData.eventDate),
        purchasePlatform: formData.purchasePlatform === "Other" ? customPlatform : formData.purchasePlatform,
        status: finalStatus,
        purchaseAccount: showCustomAccount ? customAccount : formData.purchaseAccount,
        soldPrice: showSaleDetails ? calculateNetSale() : formData.soldPrice,
        saleDate: showSaleDetails ? saleDate : formData.saleDate,
        listingPlatform: showSaleDetails ? salePlatform : formData.listingPlatform,
        sales: saleData,
        soldCount: showSaleDetails ? saleQuantity : 0,
        sellerFees: showSaleDetails
          ? saleFeePercent === "custom"
            ? Number.parseFloat(customFeePercent) || 0
            : Number.parseFloat(saleFeePercent) || 0
          : formData.sellerFees,
        isSecondaryPurchase,
        secondaryPlatform: isSecondaryPurchase 
          ? (secondaryPlatform === "Other" ? customSecondaryPlatform : secondaryPlatform) 
          : "",
      }
      console.log("[v0] Submitting single ticket:", submitData)
      try {
        await onSubmit(submitData as Omit<Ticket, "id" | "createdAt" | "updatedAt">)
        console.log("[v0] Single ticket submitted successfully")
      } catch (error) {
        console.error("[v0] Error submitting single ticket:", error)
      }
    } else {
      const ticketsToAdd = batches.map((batch) => ({
        eventName: batchEventName,
        eventDate: ensureDefaultTime(batchEventDateStr),
        venue: batchVenue,
        city: batchCity,
        country: batchCountry, // Add country to batch submission
        section: batch.section,
        row: batch.row,
        seatNumbers: batch.seatNumbers,
        quantity: batch.quantity,
        purchasePlatform: batchPurchasePlatform === "Other" ? batchCustomPlatform : batchPurchasePlatform,
        purchaseAccount: batch.purchaseAccount,
        creditCard: batch.creditCard,
        purchaseDate: batchPurchaseDate,
        costPerTicket: batch.costPerTicket,
        totalPurchaseCost: batch.costPerTicket * batch.quantity,
        listingPlatform: "", // Default empty for new tickets
        listingPrice: 0, // Default 0 for new tickets
        soldPrice: 0, // Default 0 for new tickets
        saleDate: "", // Default empty for new tickets
        sellerFees: 0, // Default 0 for new tickets
        status: "held" as TicketStatus, // Default status for new batch tickets
        notes: "", // Default empty for new tickets
        sales: [], // Default empty for new tickets
        soldCount: 0, // Default 0 for new tickets
      }))
      onSubmitBatches(ticketsToAdd)
    }
    onOpenChange(false)
  }

  const updateField = (field: string, value: any) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value }
      if (field === "costPerTicket" || field === "quantity") {
        const cost = field === "costPerTicket" ? value : prev.costPerTicket
        const qty = field === "quantity" ? value : prev.quantity
        updated.totalPurchaseCost = cost * qty
      } else if (field === "totalPurchaseCost" && lastCostField === "total") {
        // Calculate costPerTicket if totalPurchaseCost was directly edited
        const total = value
        const qty = prev.quantity
        if (qty > 0) {
          updated.costPerTicket = total / qty
        } else {
          updated.costPerTicket = 0
        }
      }
      // Auto-set currency when country changes
      if (field === "country") {
        updated.currency = getCurrencyForCountry(value)
      }
      // CHANGE: Update sale price if total cost is edited and sale details are shown
      if (field === "totalPurchaseCost" && showSaleDetails) {
        setSalePrice(value)
      }
      return updated
    })
  }

  const addBatch = () => {
    setBatches((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        purchaseAccount: "",
        creditCard: "",
        costPerTicket: 0,
        quantity: 1,
        section: "",
        row: "",
        seatNumbers: "",
        lowSeatNumber: "",
        manualSeats: "",
      },
    ])
  }

  const removeBatch = (id: string) => {
    setBatches((prev) => prev.filter((b) => b.id !== id))
  }

  // Change: Added batchSeatPatterns and batchLastCostField to updateBatch
  const updateBatch = (
    id: string,
    field: keyof (TicketBatch & { lowSeatNumber: number | ""; manualSeats: string }),
    value: any,
  ) => {
    setBatches((prev) => prev.map((b) => (b.id === id ? { ...b, [field]: value } : b)))

    // Update batchSeatPatterns if seatPattern is being changed
    if (field === "seatPattern") {
      setBatchSeatPatterns((prev) => ({ ...prev, [id]: value }))
    }

    // Update batchLastCostField if costPerTicket or quantity is being changed
    if (field === "costPerTicket" || field === "quantity") {
      setBatchLastCostField((prev) => ({ ...prev, [id]: lastCostField }))
    }
  }

  const generateSeatRange = (lowSeatNum: number | "", quantity: number, pattern: SeatPattern): string => {
    if (lowSeatNum === "" || lowSeatNum < 1) return ""
    if (pattern === "manual") return ""

    const seats: number[] = []
    let current = lowSeatNum

    for (let i = 0; i < quantity; i++) {
      seats.push(current)
      if (pattern === "consecutive") {
        current += 1
      } else {
        current += 2
      }
    }

    if (quantity === 1) return String(seats[0])
    return `${seats[0]}-${seats[seats.length - 1]}`
  }

  useEffect(() => {
    if (mode === "single" && seatPattern !== "manual" && lowSeatNumber !== "" && formData.quantity > 0) {
      updateField("seatNumbers", generateSeatRange(lowSeatNumber, formData.quantity, seatPattern))
    } else if (mode === "single" && seatPattern === "manual") {
      updateField("seatNumbers", manualSeats)
    }
  }, [lowSeatNumber, formData.quantity, seatPattern, manualSeats, mode])

  useEffect(() => {
    batches.forEach((batch) => {
      const currentBatchSeatPattern = batchSeatPatterns[batch.id] || "consecutive" // Default to consecutive
      if (currentBatchSeatPattern !== "manual" && batch.lowSeatNumber !== "" && batch.quantity > 0) {
        const seats = generateSeatRange(batch.lowSeatNumber, batch.quantity, currentBatchSeatPattern)
        updateBatch(batch.id, "seatNumbers", seats)
      } else if (currentBatchSeatPattern === "manual") {
        updateBatch(batch.id, "seatNumbers", batch.manualSeats)
      }
    })
  }, [batchSeatPatterns, batches]) // Depend on batchSeatPatterns and batches

  const filteredEvents = existingEvents.filter((e) => e.eventName.toLowerCase().includes(eventSearch.toLowerCase()))
  const filteredBatchEvents = existingEvents.filter((e) =>
    e.eventName.toLowerCase().includes(batchEventSearch.toLowerCase()),
  )
  const filteredVenues = venues.filter((v) => v.toLowerCase().includes(formData.venue?.toLowerCase() || ""))
  const filteredCities = cities.filter((c) => c.toLowerCase().includes(formData.city?.toLowerCase() || ""))
  const filteredBatchVenues = venues.filter((v) => v.toLowerCase().includes(batchVenue.toLowerCase()))
  const filteredBatchCities = cities.filter((c) => c.toLowerCase().includes(batchCity.toLowerCase()))

  const selectEvent = (event: ExistingEvent) => {
    updateField("eventName", event.eventName)
    updateField("eventDate", event.eventDate)
    updateField("venue", event.venue)
    updateField("city", event.city)
    setEventSearch("")
    setShowEventSuggestions(false)
  }

  const selectBatchEvent = (event: ExistingEvent) => {
    setBatchEventName(event.eventName)
    // Convert event date to mm/dd/yyyy format
    if (event.eventDate) {
      const d = new Date(event.eventDate)
      const month = (d.getMonth() + 1).toString().padStart(2, "0")
      const day = d.getDate().toString().padStart(2, "0")
      const year = d.getFullYear()
      setBatchEventDateStr(`${month}/${day}/${year}`)
    } else {
      setBatchEventDateStr("")
    }
    setBatchVenue(event.venue)
    setBatchCity(event.city)
    setBatchEventSearch("")
    setShowBatchEventSuggestions(false)
  }

  // DE-DUPLICATED: handleStatusChange
  // DE-DUPLICATED: handleSalePlatformChange
  // DE-DUPLICATED: calculateNetSale

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{ticket ? "Edit Ticket" : "Add New Ticket"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => { console.log("[v0] Form onSubmit triggered"); handleSubmit(e); }} className="space-y-6">
          {!ticket && (
            <Tabs value={mode} onValueChange={(v) => setMode(v as "single" | "batch")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="single">Single Ticket</TabsTrigger>
                <TabsTrigger value="batch">Batch Entry</TabsTrigger>
              </TabsList>

              <TabsContent value="single" className="space-y-4 mt-4">
                {existingEvents.length > 0 && (
                  <div className="space-y-2">
                    <Label>Quick Select Existing Event</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search existing events..."
                        value={eventSearch}
                        onChange={(e) => {
                          setEventSearch(e.target.value)
                          setShowEventSuggestions(true)
                        }}
                        onFocus={() => setShowEventSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowEventSuggestions(false), 200)}
                        className="pl-9"
                      />
                      {showEventSuggestions && eventSearch && filteredEvents.length > 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {filteredEvents.map((event, idx) => (
                            <button
                              key={idx}
                              type="button"
                              className="w-full px-3 py-2 text-left hover:bg-muted text-sm flex flex-col"
onMouseDown={(e) => {
                              e.preventDefault()
                              selectEvent(event)
                            }}
                          >
                            <span className="font-medium">{event.eventName}</span>
                            <span className="text-xs text-muted-foreground">
                              {event.eventDate ? (() => {
                                try {
                                  const d = new Date(event.eventDate)
                                  return !isNaN(d.getTime()) ? format(d, "MM/dd/yy") : event.eventDate
                                } catch {
                                  return event.eventDate
                                }
                              })() : ""}
                              {event.venue && ` - ${event.venue}`}
                              {event.city && `, ${event.city}`}
                            </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Or fill in manually below • Press{" "}
                      <kbd className="px-1.5 py-0.5 text-xs border rounded bg-muted">Ctrl+D</kbd> to use last event
                    </p>
                    {/* </CHANGE> */}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="eventName">Event Name *</Label>
                    <Input
                      id="eventName"
                      value={formData.eventName}
                      onChange={(e) => updateField("eventName", e.target.value)}
                      placeholder="Taylor Swift Eras Tour"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="eventDate">Event Date *</Label>
                    <Input
                      id="eventDate"
                      type="text"
                      value={formData.eventDate}
                      onChange={(e) => updateField("eventDate", e.target.value)}
                      placeholder="mm/dd/yyyy"
                      onFocus={selectAllOnFocus}
                    />
                    <p className="text-xs text-muted-foreground">Format: mm/dd/yyyy - Time defaults to 8:30 PM</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="venue">Venue</Label>
                    <div className="relative">
                      <Input
                        id="venue"
                        value={formData.venue}
                        onChange={(e) => {
                          const venue = e.target.value
                          updateField("venue", venue)
                          setShowVenueSuggestions(true)
                          const matchedCity = venueToCityMap.get(venue)
                          if (matchedCity) {
                            updateField("city", matchedCity)
                          }
                        }}
                        onFocus={() => setShowVenueSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowVenueSuggestions(false), 200)}
                        placeholder="SoFi Stadium"
                      />
                      {showVenueSuggestions && formData.venue && filteredVenues.length > 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {filteredVenues.slice(0, 10).map((v) => (
                            <div
                              key={v}
                              className="px-3 py-2 cursor-pointer hover:bg-muted text-sm"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                updateField("venue", v)
                                const matchedCity = venueToCityMap.get(v)
                                if (matchedCity) {
                                  updateField("city", matchedCity)
                                }
                                setShowVenueSuggestions(false)
                              }}
                            >
                              {v}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <div className="relative">
                      <Input
                        id="city"
                        value={formData.city}
                        onChange={(e) => {
                          updateField("city", e.target.value)
                          setShowCitySuggestions(true)
                        }}
                        onFocus={() => setShowCitySuggestions(true)}
                        onBlur={() => setTimeout(() => setShowCitySuggestions(false), 200)}
                        placeholder="Los Angeles, CA"
                      />
                      {showCitySuggestions && formData.city && filteredCities.length > 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {filteredCities.slice(0, 10).map((c) => (
                            <div
                              key={c}
                              className="px-3 py-2 cursor-pointer hover:bg-muted text-sm"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                updateField("city", c)
                                setShowCitySuggestions(false)
                              }}
                            >
                              {c}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country">Country *</Label>
                  <Select value={formData.country || "US"} onValueChange={(v) => updateField("country", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRY_OPTIONS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {/* </CHANGE> */}

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Seat Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="section">Section</Label>
                      <Input
                        id="section"
                        value={formData.section}
                        onChange={(e) => updateField("section", e.target.value)}
                        placeholder="Floor A"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="row">Row</Label>
                      <Input
                        id="row"
                        value={formData.row}
                        onChange={(e) => updateField("row", e.target.value)}
                        placeholder="12"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity *</Label>
                      <Input
                        id="quantity"
                        type="number"
                        min={1}
                        value={formData.quantity}
                        onChange={(e) => updateField("quantity", Number.parseInt(e.target.value) || 1)}
                        onFocus={selectAllOnFocus}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="seatPattern">Seat Pattern</Label>
                      <Select value={seatPattern} onValueChange={(v) => setSeatPattern(v as SeatPattern)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="consecutive">Consecutive</SelectItem>
                          <SelectItem value="odd">Odd</SelectItem>
                          <SelectItem value="even">Even</SelectItem>
                          <SelectItem value="manual">Manual</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {seatPattern !== "manual" ? (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="lowSeatNumber">Low Seat Number</Label>
                          <Input
                            id="lowSeatNumber"
                            type="number"
                            min={1}
                            value={lowSeatNumber}
                            onChange={(e) => setLowSeatNumber(e.target.value ? Number.parseInt(e.target.value) : "")}
                            onFocus={selectAllOnFocus}
                            placeholder="1"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Seat Range (auto)</Label>
                          <Input value={formData.seatNumbers} readOnly className="bg-muted" />
                        </div>
                      </>
                    ) : (
                      <div className="space-y-2 col-span-2">
                        <Label htmlFor="manualSeats">Seats (manual entry)</Label>
                        <Input
                          id="manualSeats"
                          value={manualSeats}
                          onChange={(e) => {
                            setManualSeats(e.target.value)
                            updateField("seatNumbers", e.target.value)
                          }}
                          placeholder="1, 3, 5, 7 or 2-8"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Purchase Details
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="purchasePlatform">Purchase Platform</Label>
                      <Select
                        value={formData.purchasePlatform}
                        onValueChange={(v) => updateField("purchasePlatform", v)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select platform" />
                        </SelectTrigger>
                        <SelectContent>
                          {PURCHASE_PLATFORMS.map((p) => (
                            <SelectItem key={p} value={p}>
                              {p}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {formData.purchasePlatform === "Other" && (
                      <div className="space-y-2">
                        <Label htmlFor="customPlatform">Custom Platform</Label>
                        <Input
                          id="customPlatform"
                          value={customPlatform}
                          onChange={(e) => setCustomPlatform(e.target.value)}
                          placeholder="Enter platform name"
                        />
                      </div>
                    )}
                    <div className="space-y-2 col-span-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="secondaryPurchase"
                          checked={isSecondaryPurchase}
                          onCheckedChange={(checked) => {
                            setIsSecondaryPurchase(checked === true)
                            if (!checked) {
                              setSecondaryPlatform("")
                              setCustomSecondaryPlatform("")
                            }
                          }}
                        />
                        <Label htmlFor="secondaryPurchase" className="text-sm font-medium cursor-pointer">
                          Secondary Market Purchase
                        </Label>
                      </div>
                    </div>
                    {isSecondaryPurchase && (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="secondaryPlatform">Secondary Platform</Label>
                          <Select
                            value={secondaryPlatform}
                            onValueChange={setSecondaryPlatform}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select platform" />
                            </SelectTrigger>
                            <SelectContent>
                              {SECONDARY_PURCHASE_PLATFORMS.map((p) => (
                                <SelectItem key={p} value={p}>
                                  {p}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {secondaryPlatform === "Other" && (
                          <div className="space-y-2">
                            <Label htmlFor="customSecondaryPlatform">Custom Secondary Platform</Label>
                            <Input
                              id="customSecondaryPlatform"
                              value={customSecondaryPlatform}
                              onChange={(e) => setCustomSecondaryPlatform(e.target.value)}
                              placeholder="Enter platform name"
                            />
                          </div>
                        )}
                      </>
                    )}
                    <div className="space-y-2">
                      <Label htmlFor="purchaseAccount">Purchase Account</Label>
                      <Select
                        value={formData.purchaseAccount}
                        onValueChange={(v) => {
                          if (v === "custom") {
                            setShowCustomAccount(true)
                            setCustomAccount("")
                          } else {
                            setShowCustomAccount(false)
                            updateField("purchaseAccount", v)
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select account" />
                        </SelectTrigger>
                        <SelectContent>
                          {purchaseAccounts.map((a) => (
                            <SelectItem key={a} value={a}>
                              {a}
                            </SelectItem>
                          ))}
                          <SelectItem value="custom">Custom...</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {showCustomAccount && (
                      <div className="space-y-2">
                        <Label htmlFor="customAccount">Custom Account</Label>
                        <Input
                          id="customAccount"
                          value={customAccount}
                          onChange={(e) => {
                            setCustomAccount(e.target.value)
                            updateField("purchaseAccount", e.target.value)
                          }}
                          placeholder="Enter account email"
                        />
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label htmlFor="creditCard">Credit Card</Label>
                      <Input
                        id="creditCard"
                        value={formData.creditCard}
                        onChange={(e) => updateField("creditCard", e.target.value)}
                        placeholder="Amex Gold"
                        list="cards-list"
                      />
                      <datalist id="cards-list">
                        {creditCards.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="purchaseDate">Purchase Date</Label>
                      <Input
                        id="purchaseDate"
                        type="date"
                        value={formData.purchaseDate}
                        onChange={(e) => updateField("purchaseDate", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="costPerTicket">Cost Per Ticket *</Label>
                      <Input
                        id="costPerTicket"
                        type="number"
                        min={0}
                        step={0.01}
                        value={formData.costPerTicket}
                        onChange={(e) => {
                          const cost = Number.parseFloat(e.target.value) || 0
                          setLastCostField("perTicket")
                          updateField("costPerTicket", cost)
                          updateField("totalPurchaseCost", cost * formData.quantity)
                        }}
                        onFocus={selectAllOnFocus}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="totalCost">Total Cost *</Label>
                      <Input
                        id="totalCost"
                        type="number"
                        min={0}
                        step={0.01}
                        value={formData.totalPurchaseCost}
                        onChange={(e) => {
                          const total = Number.parseFloat(e.target.value) || 0
                          setLastCostField("total")
                          updateField("totalPurchaseCost", total)
                          if (formData.quantity > 0) {
                            updateField("costPerTicket", total / formData.quantity)
                          }
                        }}
                        onFocus={selectAllOnFocus}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Status & Notes
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <Select value={formData.status} onValueChange={handleStatusChange}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {showCustomStatus && (
                        <Input
                          placeholder="Enter custom status..."
                          value={customStatus}
                          onChange={(e) => {
                            setCustomStatus(e.target.value)
                            updateField("status", e.target.value as TicketStatus)
                          }}
                          className="mt-2"
                        />
                      )}

                      {showSaleDetails && (
                        <div className="mt-3 p-3 border rounded-lg bg-muted/30 space-y-3">
                          <p className="text-sm font-medium text-muted-foreground">Sale Details</p>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">Quantity Sold</Label>
                              <Select
                                value={saleQuantity.toString()}
                                onValueChange={(v) => setSaleQuantity(Number.parseInt(v))}
                              >
                                <SelectTrigger className="h-8">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {Array.from({ length: formData.quantity }, (_, i) => i + 1).map((num) => (
                                    <SelectItem key={num} value={num.toString()}>
                                      {num} / {formData.quantity}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            {/* </CHANGE> */}

                            <div className="space-y-1">
                              <Label className="text-xs">Platform</Label>
                              <Select value={salePlatform} onValueChange={handleSalePlatformChange}>
                                <SelectTrigger className="h-8">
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

                            <div className="space-y-1">
                              <Label className="text-xs">Sale Date</Label>
                              <Input
                                type="date"
                                value={saleDate}
                                onChange={(e) => setSaleDate(e.target.value)}
                                className="h-8"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">Total Sale Price</Label>
                              <Input
                                type="number"
                                step="0.01"
                                value={salePrice || ""}
                                onChange={(e) => setSalePrice(Number.parseFloat(e.target.value) || 0)}
                                onFocus={selectAllOnFocus}
                                placeholder="0.00"
                                className="h-8"
                              />
                            </div>

                            <div className="space-y-1">
                              <Label className="text-xs">Platform Fee</Label>
                              <Select value={saleFeePercent} onValueChange={setSaleFeePercent}>
                                <SelectTrigger className="h-8">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {FEE_OPTIONS.map((f) => (
                                    <SelectItem key={f.value} value={f.value}>
                                      {f.label}
                                    </SelectItem>
                                  ))}
                                  <SelectItem value="custom">Custom...</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          {saleFeePercent === "custom" && (
                            <div className="space-y-1">
                              <Label className="text-xs">Custom Fee %</Label>
                              <Input
                                type="number"
                                step="0.01"
                                value={customFeePercent}
                                onChange={(e) => setCustomFeePercent(e.target.value)}
                                onFocus={selectAllOnFocus}
                                placeholder="Enter fee %"
                                className="h-8"
                              />
                            </div>
                          )}

                          {salePrice > 0 && (
                            <div className="pt-2 border-t text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Fee:</span>
                                <span>
                                  -$
                                  {(
                                    (salePrice *
                                      (saleFeePercent === "custom"
                                        ? Number.parseFloat(customFeePercent) || 0
                                        : Number.parseFloat(saleFeePercent))) /
                                    100
                                  ).toFixed(2)}
                                </span>
                              </div>
                              <div className="flex justify-between font-medium">
                                <span>Net Sale:</span>
                                <span className="text-green-600">${calculateNetSale().toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between font-medium">
                                <span>Profit:</span>
                                <span
                                  className={
                                    calculateNetSale() - formData.totalPurchaseCost >= 0
                                      ? "text-green-600"
                                      : "text-red-600"
                                  }
                                >
                                  ${(calculateNetSale() - formData.totalPurchaseCost).toFixed(2)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="space-y-2 col-span-2">
                      <Label htmlFor="notes">Notes</Label>
                      <Textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => updateField("notes", e.target.value)}
                        placeholder="Any additional notes..."
                        rows={2}
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="batch" className="space-y-6 mt-4">
                {existingEvents.length > 0 && (
                  <div className="space-y-2">
                    <Label>Quick Select Existing Event</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search existing events..."
                        value={batchEventSearch}
                        onChange={(e) => {
                          setBatchEventSearch(e.target.value)
                          setShowBatchEventSuggestions(true)
                        }}
                        onFocus={() => setShowBatchEventSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowBatchEventSuggestions(false), 200)}
                        className="pl-9"
                      />
                      {showBatchEventSuggestions && batchEventSearch && filteredBatchEvents.length > 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {filteredBatchEvents.map((event, idx) => (
                            <button
                              key={idx}
                              type="button"
                              className="w-full px-3 py-2 text-left hover:bg-muted text-sm flex flex-col"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                selectBatchEvent(event)
                              }}
                            >
                              <span className="font-medium">{event.eventName}</span>
                              <span className="text-xs text-muted-foreground">
                                {event.eventDate ? (() => {
                                  try {
                                    const d = new Date(event.eventDate)
                                    return !isNaN(d.getTime()) ? format(d, "MM/dd/yy") : event.eventDate
                                  } catch {
                                    return event.eventDate
                                  }
                                })() : ""}
                                {event.venue && ` - ${event.venue}`}
                                {event.city && `, ${event.city}`}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Or fill in manually below • Press{" "}
                      <kbd className="px-1.5 py-0.5 text-xs border rounded bg-muted">Ctrl+D</kbd> to use last event
                    </p>
                    {/* </CHANGE> */}
                  </div>
                )}

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Event Information (Shared)
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="batchEventName">Event Name *</Label>
                      <Input
                        id="batchEventName"
                        value={batchEventName}
                        onChange={(e) => setBatchEventName(e.target.value)}
                        placeholder="Taylor Swift Eras Tour"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="batchEventDate">Event Date *</Label>
                      <Input
                        id="batchEventDate"
                        type="text"
                        value={batchEventDateStr}
                        onChange={(e) => setBatchEventDateStr(e.target.value)}
                        placeholder="mm/dd/yyyy"
                        onFocus={selectAllOnFocus}
                      />
                      <p className="text-xs text-muted-foreground">Format: mm/dd/yyyy - Time defaults to 8:30 PM</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="batchVenue">Venue</Label>
                      <div className="relative">
                        <Input
                          id="batchVenue"
                          value={batchVenue}
                          onChange={(e) => {
                            const venue = e.target.value
                            setBatchVenue(venue)
                            setShowBatchVenueSuggestions(true)
                            const matchedCity = venueToCityMap.get(venue)
                            if (matchedCity) {
                              setBatchCity(matchedCity)
                            }
                          }}
                          onFocus={() => setShowBatchVenueSuggestions(true)}
                          onBlur={() => setTimeout(() => setShowBatchVenueSuggestions(false), 200)}
                          placeholder="SoFi Stadium"
                        />
                        {showBatchVenueSuggestions && batchVenue && filteredBatchVenues.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-y-auto">
                            {filteredBatchVenues.slice(0, 10).map((v) => (
                              <div
                                key={v}
                                className="px-3 py-2 cursor-pointer hover:bg-muted text-sm"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setBatchVenue(v)
                                  const matchedCity = venueToCityMap.get(v)
                                  if (matchedCity) {
                                    setBatchCity(matchedCity)
                                  }
                                  setShowBatchVenueSuggestions(false)
                                }}
                              >
                                {v}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="batchCity">City</Label>
                      <div className="relative">
                        <Input
                          id="batchCity"
                          value={batchCity}
                          onChange={(e) => {
                            setBatchCity(e.target.value)
                            setShowBatchCitySuggestions(true)
                          }}
                          onFocus={() => setShowBatchCitySuggestions(true)}
                          onBlur={() => setTimeout(() => setShowBatchCitySuggestions(false), 200)}
                          placeholder="Los Angeles, CA"
                        />
                        {showBatchCitySuggestions && batchCity && filteredBatchCities.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-y-auto">
                            {filteredBatchCities.slice(0, 10).map((c) => (
                              <div
                                key={c}
                                className="px-3 py-2 cursor-pointer hover:bg-muted text-sm"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setBatchCity(c)
                                  setShowBatchCitySuggestions(false)
                                }}
                              >
                                {c}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="batchPurchasePlatform">Purchase Platform</Label>
                      <Select value={batchPurchasePlatform} onValueChange={setBatchPurchasePlatform}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select platform" />
                        </SelectTrigger>
                        <SelectContent>
                          {PURCHASE_PLATFORMS.map((p) => (
                            <SelectItem key={p} value={p}>
                              {p}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {batchPurchasePlatform === "Other" && (
                      <div className="space-y-2">
                        <Label htmlFor="batchCustomPlatform">Custom Platform</Label>
                        <Input
                          id="batchCustomPlatform"
                          value={batchCustomPlatform}
                          onChange={(e) => setBatchCustomPlatform(e.target.value)}
                          placeholder="Enter platform name"
                        />
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label htmlFor="batchPurchaseDate">Purchase Date</Label>
                      <Input
                        id="batchPurchaseDate"
                        type="date"
                        value={batchPurchaseDate}
                        onChange={(e) => setBatchPurchaseDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="batchSeatPattern">Seat Pattern</Label>
                      <Select
                        value={batchSeatPattern}
                        onValueChange={(v) => {
                          setBatchSeatPattern(v as SeatPattern)
                          // Change: Update batchSeatPatterns when the global batchSeatPattern changes
                          batches.forEach((batch) => {
                            if (batch.id) {
                              setBatchSeatPatterns((prev) => ({ ...prev, [batch.id]: v as SeatPattern }))
                            }
                          })
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="consecutive">Consecutive</SelectItem>
                          <SelectItem value="odd">Odd</SelectItem>
                          <SelectItem value="even">Even</SelectItem>
                          <SelectItem value="manual">Manual</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="batchCountry">Country *</Label>
                  <Select value={batchCountry} onValueChange={setBatchCountry}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRY_OPTIONS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {/* </CHANGE> */}

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                      Ticket Batches
                    </h3>
                    <Button type="button" variant="outline" size="sm" onClick={addBatch}>
                      <Plus className="h-4 w-4 mr-1" /> Add Batch
                    </Button>
                  </div>
                  <div className="space-y-4">
                    {batches.map((batch, index) => (
                      <div key={batch.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">Batch {index + 1}</span>
                          {batches.length > 1 && (
                            <Button type="button" variant="ghost" size="sm" onClick={() => removeBatch(batch.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                        <div className="grid grid-cols-4 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Section</Label>
                            <Input
                              value={batch.section}
                              onChange={(e) => updateBatch(batch.id, "section", e.target.value)}
                              placeholder="Floor A"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Row</Label>
                            <Input
                              value={batch.row}
                              onChange={(e) => updateBatch(batch.id, "row", e.target.value)}
                              placeholder="12"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Qty</Label>
                            <Input
                              type="number"
                              min={1}
                              value={batch.quantity}
                              onChange={(e) => updateBatch(batch.id, "quantity", Number.parseInt(e.target.value) || 1)}
                              onFocus={selectAllOnFocus}
                            />
                          </div>
                          {batchSeatPatterns[batch.id] !== "manual" ? (
                            <div className="space-y-1">
                              <Label className="text-xs">Low Seat #</Label>
                              <Input
                                type="number"
                                min={1}
                                value={batch.lowSeatNumber}
                                onChange={(e) => {
                                  const lowSeat = e.target.value ? Number.parseInt(e.target.value) : ""
                                  updateBatch(batch.id, "lowSeatNumber", lowSeat)
                                  if (typeof lowSeat === "number") {
                                    const seats = generateSeatRange(
                                      lowSeat,
                                      batch.quantity,
                                      batchSeatPatterns[batch.id] || "consecutive",
                                    )
                                    updateBatch(batch.id, "seatNumbers", seats)
                                  }
                                }}
                                onFocus={selectAllOnFocus}
                                placeholder="1"
                              />
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <Label className="text-xs">Seats</Label>
                              <Input
                                value={batch.manualSeats}
                                onChange={(e) => {
                                  updateBatch(batch.id, "manualSeats", e.target.value)
                                  updateBatch(batch.id, "seatNumbers", e.target.value)
                                }}
                                placeholder="1,3,5"
                              />
                            </div>
                          )}
                        </div>
                        <div className="grid grid-cols-4 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Account</Label>
                            <Input
                              value={batch.purchaseAccount}
                              onChange={(e) => updateBatch(batch.id, "purchaseAccount", e.target.value)}
                              placeholder="john@email.com"
                              list={`accounts-list-${batch.id}`}
                            />
                            <datalist id={`accounts-list-${batch.id}`}>
                              {purchaseAccounts.map((a) => (
                                <option key={a} value={a} />
                              ))}
                            </datalist>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Card</Label>
                            <Input
                              value={batch.creditCard}
                              onChange={(e) => updateBatch(batch.id, "creditCard", e.target.value)}
                              placeholder="Amex Gold"
                              list={`cards-list-${batch.id}`}
                            />
                            <datalist id={`cards-list-${batch.id}`}>
                              {creditCards.map((c) => (
                                <option key={c} value={c} />
                              ))}
                            </datalist>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Cost/Ticket</Label>
                            <Input
                              type="number"
                              min={0}
                              step={0.01}
                              value={batch.costPerTicket}
                              onChange={(e) => {
                                const cost = Number.parseFloat(e.target.value) || 0
                                setBatchLastCostField((prev) => ({ ...prev, [batch.id]: "perTicket" }))
                                updateBatch(batch.id, "costPerTicket", cost)
                              }}
                              onFocus={selectAllOnFocus}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Total</Label>
                            <Input
                              type="number"
                              min={0}
                              step={0.01}
                              value={batch.costPerTicket * batch.quantity}
                              onChange={(e) => {
                                const total = Number.parseFloat(e.target.value) || 0
                                setBatchLastCostField((prev) => ({ ...prev, [batch.id]: "total" }))
                                if (batch.quantity > 0) {
                                  updateBatch(batch.id, "costPerTicket", total / batch.quantity)
                                }
                              }}
                              onFocus={selectAllOnFocus}
                            />
                          </div>
                          {/* </CHANGE> */}
                        </div>
                        {batchSeatPatterns[batch.id] !== "manual" && batch.seatNumbers && (
                          <div className="text-xs text-muted-foreground">Seats: {batch.seatNumbers}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          )}

          {ticket && (
            <>
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Event Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="eventName">Event Name *</Label>
                    <Input
                      id="eventName"
                      value={formData.eventName}
                      onChange={(e) => updateField("eventName", e.target.value)}
                      placeholder="Taylor Swift Eras Tour"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="eventDate">Event Date *</Label>
                    <Input
                      id="eventDate"
                      type="datetime-local"
                      value={formData.eventDate}
                      onChange={(e) => updateField("eventDate", e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="venue">Venue</Label>
                    <div className="relative">
                      <Input
                        id="venue"
                        value={formData.venue}
                        onChange={(e) => {
                          updateField("venue", e.target.value)
                          setShowVenueSuggestions(true)
                        }}
                        onFocus={() => setShowVenueSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowVenueSuggestions(false), 200)}
                        placeholder="SoFi Stadium"
                      />
                      {showVenueSuggestions && formData.venue && filteredVenues.length > 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {filteredVenues.slice(0, 10).map((v) => (
                            <div
                              key={v}
                              className="px-3 py-2 cursor-pointer hover:bg-muted text-sm"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                updateField("venue", v)
                                setShowVenueSuggestions(false)
                              }}
                            >
                              {v}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <div className="relative">
                      <Input
                        id="city"
                        value={formData.city}
                        onChange={(e) => {
                          updateField("city", e.target.value)
                          setShowCitySuggestions(true)
                        }}
                        onFocus={() => setShowCitySuggestions(true)}
                        onBlur={() => setTimeout(() => setShowCitySuggestions(false), 200)}
                        placeholder="Los Angeles, CA"
                      />
                      {showCitySuggestions && formData.city && filteredCities.length > 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {filteredCities.slice(0, 10).map((c) => (
                            <div
                              key={c}
                              className="px-3 py-2 cursor-pointer hover:bg-muted text-sm"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                updateField("city", c)
                                setShowCitySuggestions(false)
                              }}
                            >
                              {c}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Seat Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="section">Section</Label>
                    <Input
                      id="section"
                      value={formData.section}
                      onChange={(e) => updateField("section", e.target.value)}
                      placeholder="Floor A"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="row">Row</Label>
                    <Input
                      id="row"
                      value={formData.row}
                      onChange={(e) => updateField("row", e.target.value)}
                      placeholder="12"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="seatNumbers">Seats</Label>
                    <Input
                      id="seatNumbers"
                      value={formData.seatNumbers}
                      onChange={(e) => updateField("seatNumbers", e.target.value)}
                      placeholder="1-4"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min={1}
                      value={formData.quantity}
                      onChange={(e) => updateField("quantity", Number.parseInt(e.target.value) || 1)}
                      onFocus={selectAllOnFocus}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Purchase Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="purchasePlatform">Purchase Platform</Label>
                    <Select value={formData.purchasePlatform} onValueChange={(v) => updateField("purchasePlatform", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select platform" />
                      </SelectTrigger>
                      <SelectContent>
                        {PURCHASE_PLATFORMS.map((p) => (
                          <SelectItem key={p} value={p}>
                            {p}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {formData.purchasePlatform === "Other" && (
                    <div className="space-y-2">
                      <Label htmlFor="customPlatform">Custom Platform</Label>
                      <Input
                        id="customPlatform"
                        value={customPlatform}
                        onChange={(e) => setCustomPlatform(e.target.value)}
                        placeholder="Enter platform name"
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="purchaseAccount">Purchase Account</Label>
                    <Select
                      value={formData.purchaseAccount}
                      onValueChange={(v) => {
                        if (v === "custom") {
                          setShowCustomAccount(true)
                          setCustomAccount("")
                        } else {
                          setShowCustomAccount(false)
                          updateField("purchaseAccount", v)
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select account" />
                      </SelectTrigger>
                      <SelectContent>
                        {purchaseAccounts.map((a) => (
                          <SelectItem key={a} value={a}>
                            {a}
                          </SelectItem>
                        ))}
                        <SelectItem value="custom">Custom...</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {showCustomAccount && (
                    <div className="space-y-2">
                      <Label htmlFor="customAccount">Custom Account</Label>
                      <Input
                        id="customAccount"
                        value={customAccount}
                        onChange={(e) => {
                          setCustomAccount(e.target.value)
                          updateField("purchaseAccount", e.target.value)
                        }}
                        placeholder="Enter account email"
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="creditCard">Credit Card</Label>
                    <Input
                      id="creditCard"
                      value={formData.creditCard}
                      onChange={(e) => updateField("creditCard", e.target.value)}
                      placeholder="Amex Gold"
                      list="cards-list"
                    />
                    <datalist id="cards-list">
                      {creditCards.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="purchaseDate">Purchase Date</Label>
                    <Input
                      id="purchaseDate"
                      type="date"
                      value={formData.purchaseDate}
                      onChange={(e) => updateField("purchaseDate", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="costPerTicket">Cost Per Ticket</Label>
                    <Input
                      id="costPerTicket"
                      type="number"
                      min={0}
                      step={0.01}
                      value={formData.costPerTicket}
                      onChange={(e) => {
                        const cost = Number.parseFloat(e.target.value) || 0
                        setLastCostField("perTicket")
                        updateField("costPerTicket", cost)
                        updateField("totalPurchaseCost", cost * formData.quantity)
                      }}
                      onFocus={selectAllOnFocus}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="totalCost">Total Cost</Label>
                    <Input
                      id="totalCost"
                      type="number"
                      min={0}
                      step={0.01}
                      value={formData.totalPurchaseCost}
                      onChange={(e) => {
                        const total = Number.parseFloat(e.target.value) || 0
                        setLastCostField("total")
                        updateField("totalPurchaseCost", total)
                        if (formData.quantity > 0) {
                          updateField("costPerTicket", total / formData.quantity)
                        }
                      }}
                      onFocus={selectAllOnFocus}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Status & Notes</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={formData.status} onValueChange={handleStatusChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_OPTIONS.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {/* Show custom status input if 'other' is selected */}
                  {showCustomStatus && (
                    <div className="space-y-2">
                      <Label htmlFor="customStatus">Custom Status</Label>
                      <Input
                        id="customStatus"
                        value={customStatus}
                        onChange={(e) => {
                          setCustomStatus(e.target.value)
                          updateField("status", e.target.value as TicketStatus)
                        }}
                        placeholder="Enter custom status"
                      />
                    </div>
                  )}
                  {/* Sale details section */}
                  {showSaleDetails && (
                    <div className="space-y-4 border rounded-md p-3">
                      <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        Sale Details
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor="saleQuantity">Quantity Sold</Label>
                          <Select
                            value={saleQuantity.toString()}
                            onValueChange={(v) => setSaleQuantity(Number.parseInt(v))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: formData.quantity }, (_, i) => i + 1).map((num) => (
                                <SelectItem key={num} value={num.toString()}>
                                  {num} / {formData.quantity}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {/* </CHANGE> */}
                        <div className="space-y-2">
                          <Label htmlFor="salePlatform">Sale Platform</Label>
                          <Select value={salePlatform} onValueChange={handleSalePlatformChange}>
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
                          <Label htmlFor="salePrice">Gross Sale Price</Label>
                          <Input
                            id="salePrice"
                            type="number"
                            min={0}
                            step={0.01}
                            value={salePrice}
                            onChange={(e) => {
                              const price = Number.parseFloat(e.target.value) || 0
                              setSalePrice(price)
                              updateField("soldPrice", price) // Update formData.soldPrice as well
                            }}
                            onFocus={selectAllOnFocus}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="saleFeePercent">Fee Percentage</Label>
                          <Select value={saleFeePercent} onValueChange={setSaleFeePercent}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {FEE_OPTIONS.map((fee) => (
                                <SelectItem key={fee.value} value={fee.value.toString()}>
                                  {fee.label}
                                </SelectItem>
                              ))}
                              <SelectItem value="custom">Custom...</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {saleFeePercent === "custom" && (
                          <div className="space-y-2">
                            <Label htmlFor="customFeePercent">Custom Fee %</Label>
                            <Input
                              id="customFeePercent"
                              type="number"
                              min={0}
                              value={customFeePercent}
                              onChange={(e) => {
                                setCustomFeePercent(e.target.value)
                                setSaleFeePercent("custom") // Ensure custom is selected
                              }}
                              onFocus={selectAllOnFocus}
                            />
                          </div>
                        )}
                        <div className="space-y-2">
                          <Label htmlFor="saleDate">Sale Date</Label>
                          <Input
                            id="saleDate"
                            type="date"
                            value={saleDate}
                            onChange={(e) => setSaleDate(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2 col-span-2">
                          <Label>Net Sale Price</Label>
                          <Input value={calculateNetSale()} readOnly className="bg-muted" />
                        </div>
                      </div>
                    </div>
                  )}
                  {/* </CHANGE> */}
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => updateField("notes", e.target.value)}
                      placeholder="Any additional notes..."
                      rows={2}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">
              {ticket ? "Update" : "Add"} Ticket{" "}
              <kbd className="ml-2 px-1.5 py-0.5 text-xs border rounded bg-muted/50">Ctrl+Enter</kbd>
              {/* </CHANGE> */}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
