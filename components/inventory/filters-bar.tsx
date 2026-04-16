"use client"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Search, X, ArrowUpDown } from "lucide-react"
import type { TicketStatus } from "@/lib/types"
import { STATUS_OPTIONS } from "@/lib/tickets"

export type SortOption = "upcoming" | "name-asc" | "name-desc" | "date-asc" | "date-desc" | "profit-desc" | "profit-asc"
export type UpcomingDays = "all" | "7" | "14" | "21" | "30" | "45" | "60"

interface FiltersBarProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  statusFilter: TicketStatus | "all" | "unsold" // Added "unsold" type
  onStatusChange: (status: TicketStatus | "all" | "unsold") => void
  platformFilter: string
  onPlatformChange: (platform: string) => void
  platforms: string[]
  countryFilter: string // Added country filter prop
  onCountryChange: (country: string) => void
  dateRange: { start: string; end: string }
  onDateRangeChange: (range: { start: string; end: string }) => void
  onClearFilters: () => void
  hasActiveFilters: boolean
  sortBy: SortOption
  onSortChange: (sort: SortOption) => void
  upcomingDays: UpcomingDays
  onUpcomingDaysChange: (days: UpcomingDays) => void
}

export function FiltersBar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  platformFilter,
  onPlatformChange,
  platforms,
  countryFilter, // Destructured country filter props
  onCountryChange,
  dateRange,
  onDateRangeChange,
  onClearFilters,
  hasActiveFilters,
  sortBy,
  onSortChange,
  upcomingDays,
  onUpcomingDaysChange,
}: FiltersBarProps) {
  const isUnsoldActive = statusFilter === "unsold"
  const isSoldActive = statusFilter === "sold"
  const isNext7Active = upcomingDays === "7"
  const isUSMarketActive = countryFilter === "US/CA"
  const isILMarketActive = countryFilter === "IL"

  const handleQuickFilterUnsold = () => {
    if (isUnsoldActive) {
      onStatusChange("all")
    } else {
      onStatusChange("unsold")
    }
  }

  const handleQuickFilterSold = () => {
    if (isSoldActive) {
      onStatusChange("all")
    } else {
      onStatusChange("sold")
    }
  }

  const handleQuickFilterNext7 = () => {
    if (isNext7Active) {
      onUpcomingDaysChange("all")
    } else {
      onUpcomingDaysChange("7")
    }
  }

  const handleQuickFilterUSMarket = () => {
    if (isUSMarketActive) {
      onCountryChange("all")
    } else {
      onCountryChange("US/CA")
    }
  }

  const handleQuickFilterILMarket = () => {
    if (isILMarketActive) {
      onCountryChange("all")
    } else {
      onCountryChange("IL")
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 px-4 pt-4">
        <span className="text-sm text-muted-foreground">Quick Filters:</span>
        <Badge
          variant={isUnsoldActive ? "default" : "outline"}
          className="cursor-pointer hover:bg-primary/90"
          onClick={handleQuickFilterUnsold}
        >
          Unsold
        </Badge>
        <Badge
          variant={isSoldActive ? "default" : "outline"}
          className="cursor-pointer hover:bg-primary/90"
          onClick={handleQuickFilterSold}
        >
          Sold
        </Badge>
        <Badge
          variant={isNext7Active ? "default" : "outline"}
          className="cursor-pointer hover:bg-primary/90"
          onClick={handleQuickFilterNext7}
        >
          Next 7 Days
        </Badge>
        <Badge
          variant={isUSMarketActive ? "default" : "outline"}
          className="cursor-pointer hover:bg-primary/90"
          onClick={handleQuickFilterUSMarket}
        >
          US Market
        </Badge>
        <Badge
          variant={isILMarketActive ? "default" : "outline"}
          className="cursor-pointer hover:bg-primary/90"
          onClick={handleQuickFilterILMarket}
        >
          IL Market
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-3 p-4 bg-card border rounded-lg">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search events, venues, sections..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={sortBy} onValueChange={(v) => onSortChange(v as SortOption)}>
          <SelectTrigger className="w-[180px]">
            <ArrowUpDown className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="upcoming">Upcoming First</SelectItem>
            <SelectItem value="name-asc">Event Name A-Z</SelectItem>
            <SelectItem value="name-desc">Event Name Z-A</SelectItem>
            <SelectItem value="date-asc">Date (Oldest)</SelectItem>
            <SelectItem value="date-desc">Date (Newest)</SelectItem>
            <SelectItem value="profit-desc">Profit (High-Low)</SelectItem>
            <SelectItem value="profit-asc">Profit (Low-High)</SelectItem>
          </SelectContent>
        </Select>

        <Select value={upcomingDays} onValueChange={(v) => onUpcomingDaysChange(v as UpcomingDays)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Event Date" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Dates</SelectItem>
            <SelectItem value="7">Next 7 Days</SelectItem>
            <SelectItem value="14">Next 14 Days</SelectItem>
            <SelectItem value="21">Next 21 Days</SelectItem>
            <SelectItem value="30">Next 30 Days</SelectItem>
            <SelectItem value="45">Next 45 Days</SelectItem>
            <SelectItem value="60">Next 60 Days</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={(v) => onStatusChange(v as TicketStatus | "all" | "unsold")}>
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value} className="capitalize">
                {s.label}
              </SelectItem>
            ))}
            <SelectItem value="unsold">Unsold</SelectItem> {/* Added "unsold" option */}
          </SelectContent>
        </Select>

        <Select value={platformFilter} onValueChange={onPlatformChange}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Platform" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Platforms</SelectItem>
            {platforms.map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={countryFilter} onValueChange={onCountryChange}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Country" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Countries</SelectItem>
            <SelectItem value="US">United States</SelectItem>
            <SelectItem value="CA">Canada</SelectItem>
            <SelectItem value="IL">Israel</SelectItem>
            <SelectItem value="US/CA">US & Canada</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={dateRange.start}
            onChange={(e) => onDateRangeChange({ ...dateRange, start: e.target.value })}
            className="w-[140px]"
            placeholder="From"
          />
          <span className="text-muted-foreground">to</span>
          <Input
            type="date"
            value={dateRange.end}
            onChange={(e) => onDateRangeChange({ ...dateRange, end: e.target.value })}
            className="w-[140px]"
            placeholder="To"
          />
        </div>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={onClearFilters}>
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        )}
      </div>
    </div>
  )
}
