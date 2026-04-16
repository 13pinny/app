"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import type { Ticket } from "@/lib/types"
import { STATUS_OPTIONS } from "@/lib/types"

interface BulkEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedTickets: Ticket[]
  onSave: (updates: Partial<Ticket>) => void
  venues: string[]
  cities: string[]
}

type EditableField = "eventName" | "eventDate" | "venue" | "city" | "section" | "row" | "status"

export function BulkEditDialog({ open, onOpenChange, selectedTickets, onSave, venues, cities }: BulkEditDialogProps) {
  const [enabledFields, setEnabledFields] = useState<Set<EditableField>>(new Set())
  const [eventName, setEventName] = useState("")
  const [eventDate, setEventDate] = useState<Date | undefined>()
  const [venue, setVenue] = useState("")
  const [city, setCity] = useState("")
  const [section, setSection] = useState("")
  const [row, setRow] = useState("")
  const [status, setStatus] = useState<string>("")
  const [showVenueSuggestions, setShowVenueSuggestions] = useState(false)
  const [showCitySuggestions, setShowCitySuggestions] = useState(false)

  useEffect(() => {
    if (open) {
      // Reset form when dialog opens
      setEnabledFields(new Set())
      setEventName("")
      setEventDate(undefined)
      setVenue("")
      setCity("")
      setSection("")
      setRow("")
      setStatus("")
    }
  }, [open])

  const toggleField = (field: EditableField) => {
    const newEnabled = new Set(enabledFields)
    if (newEnabled.has(field)) {
      newEnabled.delete(field)
    } else {
      newEnabled.add(field)
    }
    setEnabledFields(newEnabled)
  }

  const filteredVenues = venues.filter((v) => v.toLowerCase().includes(venue.toLowerCase()))

  const filteredCities = cities.filter((c) => c.toLowerCase().includes(city.toLowerCase()))

  const handleSave = () => {
    const updates: Partial<Ticket> = {}

    if (enabledFields.has("eventName") && eventName) {
      updates.eventName = eventName
    }
    if (enabledFields.has("eventDate") && eventDate) {
      updates.eventDate = eventDate.toISOString()
    }
    if (enabledFields.has("venue") && venue) {
      updates.venue = venue
    }
    if (enabledFields.has("city") && city) {
      updates.city = city
    }
    if (enabledFields.has("section")) {
      updates.section = section
    }
    if (enabledFields.has("row")) {
      updates.row = row
    }
    if (enabledFields.has("status") && status) {
      updates.status = status as Ticket["status"]
    }

    if (Object.keys(updates).length > 0) {
      onSave(updates)
    }
    onOpenChange(false)
  }

  const selectAllOnFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Bulk Edit {selectedTickets.length} Tickets</DialogTitle>
          <DialogDescription>
            Check the fields you want to update. Only checked fields will be changed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Event Name */}
          <div className="flex items-start gap-3">
            <Checkbox
              id="enable-eventName"
              checked={enabledFields.has("eventName")}
              onCheckedChange={() => toggleField("eventName")}
              className="mt-2"
            />
            <div className="flex-1 space-y-1">
              <Label htmlFor="eventName" className={cn(!enabledFields.has("eventName") && "text-muted-foreground")}>
                Event Name
              </Label>
              <Input
                id="eventName"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                onFocus={selectAllOnFocus}
                disabled={!enabledFields.has("eventName")}
                placeholder="Enter new event name"
              />
            </div>
          </div>

          {/* Event Date */}
          <div className="flex items-start gap-3">
            <Checkbox
              id="enable-eventDate"
              checked={enabledFields.has("eventDate")}
              onCheckedChange={() => toggleField("eventDate")}
              className="mt-2"
            />
            <div className="flex-1 space-y-1">
              <Label className={cn(!enabledFields.has("eventDate") && "text-muted-foreground")}>Event Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start text-left font-normal", !eventDate && "text-muted-foreground")}
                    disabled={!enabledFields.has("eventDate")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {eventDate ? format(eventDate, "MM/dd/yy") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={eventDate} onSelect={setEventDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Venue */}
          <div className="flex items-start gap-3">
            <Checkbox
              id="enable-venue"
              checked={enabledFields.has("venue")}
              onCheckedChange={() => toggleField("venue")}
              className="mt-2"
            />
            <div className="flex-1 space-y-1 relative">
              <Label htmlFor="venue" className={cn(!enabledFields.has("venue") && "text-muted-foreground")}>
                Venue
              </Label>
              <Input
                id="venue"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                onFocus={(e) => {
                  selectAllOnFocus(e)
                  setShowVenueSuggestions(true)
                }}
                onBlur={() => setTimeout(() => setShowVenueSuggestions(false), 200)}
                disabled={!enabledFields.has("venue")}
                placeholder="Enter venue"
              />
              {showVenueSuggestions && venue && filteredVenues.length > 0 && enabledFields.has("venue") && (
                <div className="absolute z-10 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-32 overflow-auto">
                  {filteredVenues.slice(0, 5).map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                      onMouseDown={() => {
                        setVenue(v)
                        setShowVenueSuggestions(false)
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* City */}
          <div className="flex items-start gap-3">
            <Checkbox
              id="enable-city"
              checked={enabledFields.has("city")}
              onCheckedChange={() => toggleField("city")}
              className="mt-2"
            />
            <div className="flex-1 space-y-1 relative">
              <Label htmlFor="city" className={cn(!enabledFields.has("city") && "text-muted-foreground")}>
                City
              </Label>
              <Input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onFocus={(e) => {
                  selectAllOnFocus(e)
                  setShowCitySuggestions(true)
                }}
                onBlur={() => setTimeout(() => setShowCitySuggestions(false), 200)}
                disabled={!enabledFields.has("city")}
                placeholder="Enter city"
              />
              {showCitySuggestions && city && filteredCities.length > 0 && enabledFields.has("city") && (
                <div className="absolute z-10 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-32 overflow-auto">
                  {filteredCities.slice(0, 5).map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                      onMouseDown={() => {
                        setCity(c)
                        setShowCitySuggestions(false)
                      }}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section */}
          <div className="flex items-start gap-3">
            <Checkbox
              id="enable-section"
              checked={enabledFields.has("section")}
              onCheckedChange={() => toggleField("section")}
              className="mt-2"
            />
            <div className="flex-1 space-y-1">
              <Label htmlFor="section" className={cn(!enabledFields.has("section") && "text-muted-foreground")}>
                Section
              </Label>
              <Input
                id="section"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                onFocus={selectAllOnFocus}
                disabled={!enabledFields.has("section")}
                placeholder="Enter section"
              />
            </div>
          </div>

          {/* Row */}
          <div className="flex items-start gap-3">
            <Checkbox
              id="enable-row"
              checked={enabledFields.has("row")}
              onCheckedChange={() => toggleField("row")}
              className="mt-2"
            />
            <div className="flex-1 space-y-1">
              <Label htmlFor="row" className={cn(!enabledFields.has("row") && "text-muted-foreground")}>
                Row
              </Label>
              <Input
                id="row"
                value={row}
                onChange={(e) => setRow(e.target.value)}
                onFocus={selectAllOnFocus}
                disabled={!enabledFields.has("row")}
                placeholder="Enter row"
              />
            </div>
          </div>

          {/* Status */}
          <div className="flex items-start gap-3">
            <Checkbox
              id="enable-status"
              checked={enabledFields.has("status")}
              onCheckedChange={() => toggleField("status")}
              className="mt-2"
            />
            <div className="flex-1 space-y-1">
              <Label className={cn(!enabledFields.has("status") && "text-muted-foreground")}>Status</Label>
              <Select value={status} onValueChange={setStatus} disabled={!enabledFields.has("status")}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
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
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={enabledFields.size === 0}>
            Update {selectedTickets.length} Tickets
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
