"use client"

import { useState, useMemo } from "react"
import useSWR from "swr"
import { Header } from "@/components/header"
import { StatsCards } from "@/components/dashboard/stats-cards"
import { ProfitCharts } from "@/components/dashboard/profit-charts"
import { EventStats } from "@/components/dashboard/event-stats"
import { MarketBreakdown } from "@/components/dashboard/market-breakdown"
import { TicketTable } from "@/components/inventory/ticket-table"
import { TicketForm } from "@/components/inventory/ticket-form"
import { FiltersBar, type SortOption, type UpcomingDays } from "@/components/inventory/filters-bar"
import { ImportDialog } from "@/components/import-dialog"
import { RecordSaleDialog } from "@/components/inventory/record-sale-dialog"
import { QuickSaleDialog } from "@/components/inventory/quick-sale-dialog"
import { MonthlyProfit } from "@/components/dashboard/monthly-profit"
import { MaaserPage } from "@/components/maaser/maaser-page"
import { CashBackPage } from "@/components/cashback/cashback-page"
import { MasterPage } from "@/components/master/master-page"
import { ExpensesPage } from "@/components/expenses/expenses-page"
import { PendingInventoryPage } from "@/components/pending/pending-inventory-page"
import { AlertsPage } from "@/components/alerts/alerts-page"
import {
  getTickets,
  addTicket,
  addMultipleTickets,
  updateTicket,
  updateMultipleTickets,
  deleteTicket,
  deleteMultipleTickets,
  duplicateTicket,
  calculateProfit,
} from "@/lib/tickets"
import { getMaaserDonations, addMaaserDonation, updateMaaserDonation, deleteMaaserDonation } from "@/lib/maaser"
import { getCashBacks, addCashBack, updateCashBack, deleteCashBack } from "@/lib/cashback"
import { getExpenses, addExpense, updateExpense, deleteExpense } from "@/lib/expenses"
import { getPendingTickets, rejectPendingTicket } from "@/lib/pending-tickets"
import {
  getPriceWatches,
  addPriceWatch,
  deletePriceWatch,
  updatePriceWatch,
  updateMarketPrice,
  getPriceAlerts,
  markAlertRead,
  markAllAlertsRead,
  deleteAlert,
  clearAllAlerts,
  evaluateAlerts,
} from "@/lib/price-watch"
import type { Ticket, TicketStatus, DashboardStats, TimePeriod, MaaserDonation, CashBack, Expense, PendingTicket, PriceWatch, PriceAlert } from "@/lib/types"
import { DEFAULT_PURCHASE_ACCOUNTS } from "@/lib/types"

function filterByPeriod(tickets: Ticket[], period: TimePeriod): Ticket[] {
  if (period === "all") return tickets

  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  let cutoffDate: Date
  switch (period) {
    case "day":
      cutoffDate = startOfDay
      break
    case "week":
      cutoffDate = new Date(startOfDay.getTime() - 6 * 24 * 60 * 60 * 1000)
      break
    case "month":
      cutoffDate = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1)
      break
    default:
      return tickets
  }

  return tickets.filter((t) => {
    const purchaseDate = t.purchaseDate ? new Date(t.purchaseDate) : null
    const saleDate = t.saleDate ? new Date(t.saleDate) : null
    return (purchaseDate && purchaseDate >= cutoffDate) || (saleDate && saleDate >= cutoffDate)
  })
}

function calculateStats(tickets: Ticket[]): DashboardStats {
  const held = tickets.filter((t) => t.status === "held")
  const listed = tickets.filter((t) => t.status === "listed")
  const sold = tickets.filter((t) => t.status === "sold")

  const totalCashInvested = tickets
    .filter((t) => t.status !== "cancelled")
    .reduce((sum, t) => sum + t.totalPurchaseCost, 0)

  const totalSales = sold.reduce((sum, t) => sum + t.soldPrice * t.quantity, 0)
  const netProfit = sold.reduce((sum, t) => sum + calculateProfit(t), 0)
  const openExposure = [...held, ...listed].reduce((sum, t) => sum + t.totalPurchaseCost, 0)
  const totalInventoryValue = listed.reduce((sum, t) => sum + t.listingPrice * t.quantity, 0)

  return {
    totalInventoryValue,
    totalCashInvested,
    totalSales,
    netProfit,
    openExposure,
    ticketCount: tickets.length,
    soldCount: sold.length,
    listedCount: listed.length,
    heldCount: held.length,
  }
}

export default function Home() {
  const { data: tickets = [], mutate, isLoading } = useSWR("tickets", getTickets)
  const { data: donations = [], mutate: mutateDonations } = useSWR("maaser", getMaaserDonations)
  const { data: cashbacks = [], mutate: mutateCashBacks } = useSWR("cashback", getCashBacks)
  const { data: expenses = [], mutate: mutateExpenses } = useSWR("expenses", getExpenses)
  const { data: pendingTickets = [], mutate: mutatePendingTickets } = useSWR("pendingTickets", getPendingTickets)
  const { data: priceWatches = [], mutate: mutatePriceWatches } = useSWR("priceWatches", getPriceWatches)
  const { data: priceAlerts = [], mutate: mutatePriceAlerts } = useSWR("priceAlerts", getPriceAlerts)

  const [showDashboard, setShowDashboard] = useState(true)
  const [currentView, setCurrentView] = useState<"inventory" | "maaser" | "cashback" | "master" | "expenses" | "pending" | "alerts">("inventory")
  const [formOpen, setFormOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null)
  const [saleDialogOpen, setSaleDialogOpen] = useState(false)
  const [saleTicket, setSaleTicket] = useState<Ticket | null>(null)
  const [quickSaleOpen, setQuickSaleOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "all" | "unsold">("all")
  const [platformFilter, setPlatformFilter] = useState("all")
  const [countryFilter, setCountryFilter] = useState("all")
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: "", end: "" })
  const [sortBy, setSortBy] = useState<SortOption>("upcoming")
  const [upcomingDays, setUpcomingDays] = useState<UpcomingDays>("all")

  const uniquePlatforms = useMemo(() => {
    const platforms = new Set<string>()
    tickets.forEach((t) => {
      if (t.purchasePlatform) platforms.add(t.purchasePlatform)
      if (t.listingPlatform) platforms.add(t.listingPlatform)
    })
    return Array.from(platforms).sort()
  }, [tickets])

  const uniqueAccounts = useMemo(() => {
    const historyAccounts = [...new Set(tickets.map((t) => t.purchaseAccount).filter(Boolean))]
    const combined = [...DEFAULT_PURCHASE_ACCOUNTS]
    historyAccounts.forEach((acc) => {
      if (!combined.includes(acc) && acc !== "Other") {
        combined.push(acc)
      }
    })
    return combined
  }, [tickets])

  const uniqueCards = useMemo(() => {
    return [...new Set(tickets.map((t) => t.creditCard).filter(Boolean))]
  }, [tickets])

  const uniqueVenues = useMemo(() => {
    return [...new Set(tickets.map((t) => t.venue).filter(Boolean))].sort()
  }, [tickets])

  const uniqueCities = useMemo(() => {
    return [...new Set(tickets.map((t) => t.city).filter(Boolean))].sort()
  }, [tickets])

  const venueToCityMap = useMemo(() => {
    const map = new Map<string, string>()
    tickets.forEach((t) => {
      if (t.venue && t.city) {
        map.set(t.venue, t.city)
      }
    })
    return map
  }, [tickets])

  const uniqueEvents = useMemo(() => {
    const eventMap = new Map<string, { eventName: string; eventDate: string; venue: string; city: string }>()
    tickets.forEach((t) => {
      // Skip tickets with missing required fields
      if (!t.eventName) return
      
      const key = `${t.eventName}-${t.eventDate || ""}`
      if (!eventMap.has(key)) {
        eventMap.set(key, {
          eventName: t.eventName || "",
          eventDate: t.eventDate || "",
          venue: t.venue || "",
          city: t.city || "",
        })
      }
    })
    return Array.from(eventMap.values()).sort((a, b) => (a.eventName || "").localeCompare(b.eventName || ""))
  }, [tickets])

  const uniqueCountries = useMemo(() => {
    return [...new Set(tickets.map((t) => t.country).filter(Boolean))].sort()
  }, [tickets])

  const filteredTickets = useMemo(() => {
    const result = tickets.filter((ticket) => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const searchFields = [
          ticket.eventName,
          ticket.venue,
          ticket.city,
          ticket.section,
          ticket.row,
          ticket.purchasePlatform,
          ticket.listingPlatform,
          ticket.notes,
        ]
        if (!searchFields.some((f) => f?.toLowerCase().includes(query))) {
          return false
        }
      }

      if (statusFilter === "unsold") {
        if (ticket.status === "sold" || ticket.soldCount >= ticket.quantity) {
          return false
        }
      } else if (statusFilter !== "all" && ticket.status !== statusFilter) {
        return false
      }

      if (platformFilter !== "all") {
        if (ticket.purchasePlatform !== platformFilter && ticket.listingPlatform !== platformFilter) {
          return false
        }
      }

      if (countryFilter !== "all") {
        if (countryFilter === "US/CA") {
          if (ticket.country !== "US" && ticket.country !== "CA") {
            return false
          }
        } else if (ticket.country !== countryFilter) {
          return false
        }
      }

      if (upcomingDays !== "all") {
        const eventDate = new Date(ticket.eventDate)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const futureDate = new Date(today)
        futureDate.setDate(futureDate.getDate() + Number.parseInt(upcomingDays))

        if (eventDate < today || eventDate > futureDate) {
          return false
        }
      }

      if (dateRange.start || dateRange.end) {
        const eventDate = new Date(ticket.eventDate)
        if (dateRange.start && eventDate < new Date(dateRange.start)) return false
        if (dateRange.end && eventDate > new Date(dateRange.end)) return false
      }

      return true
    })

    result.sort((a, b) => {
      switch (sortBy) {
        case "upcoming": {
          const today = new Date()
          const dateA = new Date(a.eventDate)
          const dateB = new Date(b.eventDate)
          const aIsFuture = dateA >= today
          const bIsFuture = dateB >= today
          if (aIsFuture && !bIsFuture) return -1
          if (!aIsFuture && bIsFuture) return 1
          return dateA.getTime() - dateB.getTime()
        }
        case "name-asc":
          return a.eventName.localeCompare(b.eventName)
        case "name-desc":
          return b.eventName.localeCompare(a.eventName)
        case "date-asc":
          return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime()
        case "date-desc":
          return new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
        case "profit-desc":
          return calculateProfit(b) - calculateProfit(a)
        case "profit-asc":
          return calculateProfit(a) - calculateProfit(b)
        default:
          return 0
      }
    })

    return result
  }, [tickets, searchQuery, statusFilter, platformFilter, countryFilter, dateRange, sortBy, upcomingDays])

  const statsByPeriod = useMemo(() => {
    return {
      day: calculateStats(filterByPeriod(tickets, "day")),
      week: calculateStats(filterByPeriod(tickets, "week")),
      month: calculateStats(filterByPeriod(tickets, "month")),
      all: calculateStats(tickets),
    }
  }, [tickets])

  const hasActiveFilters =
    searchQuery !== "" ||
    statusFilter !== "all" ||
    platformFilter !== "all" ||
    countryFilter !== "all" ||
    dateRange.start !== "" ||
    dateRange.end !== "" ||
    upcomingDays !== "all" ||
    sortBy !== "upcoming"

  const handleAddTicket = async (ticketData: Omit<Ticket, "id" | "createdAt" | "updatedAt">) => {
    console.log("[v0] handleAddTicket called with:", ticketData)
    try {
      await addTicket(ticketData)
      console.log("[v0] Ticket added, calling mutate")
      mutate()
    } catch (error) {
      console.error("[v0] Error in handleAddTicket:", error)
    }
  }

  const handleAddBatchTickets = async (ticketsData: Omit<Ticket, "id" | "createdAt" | "updatedAt">[]) => {
    await addMultipleTickets(ticketsData)
    mutate()
  }

  const handleEditTicket = async (ticketData: Omit<Ticket, "id" | "createdAt" | "updatedAt">) => {
    if (editingTicket) {
      await updateTicket(editingTicket.id, ticketData)
      setEditingTicket(null)
      mutate()
    }
  }

  const handleInlineUpdate = async (id: string, field: keyof Ticket, value: any) => {
    await updateTicket(id, { [field]: value })
    mutate()
  }

  const handleDuplicate = async (ticket: Ticket) => {
    await duplicateTicket(ticket)
    mutate()
  }

  const handleDelete = async (id: string) => {
    await deleteTicket(id)
    mutate()
  }

  const handleBulkDelete = async (ids: string[]) => {
    await deleteMultipleTickets(ids)
    mutate()
  }

  const handleBulkEdit = async (ids: string[], updates: Partial<Ticket>) => {
    await updateMultipleTickets(ids, updates)
    mutate()
  }

  const handleImport = async (importedTickets: Omit<Ticket, "id" | "createdAt" | "updatedAt">[]) => {
    for (const ticket of importedTickets) {
      await addTicket(ticket)
    }
    mutate()
  }

  const handleRecordSale = (ticket: Ticket) => {
    setSaleTicket(ticket)
    setSaleDialogOpen(true)
  }

  const handleSaveSale = async (id: string, updates: Partial<Ticket>) => {
    await updateTicket(id, updates)
    mutate()
  }

  const clearFilters = () => {
    setSearchQuery("")
    setStatusFilter("all")
    setPlatformFilter("all")
    setCountryFilter("all")
    setDateRange({ start: "", end: "" })
    setSortBy("upcoming")
    setUpcomingDays("all")
  }

  const currentMonthProfit = useMemo(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth()
    const monthStart = new Date(Date.UTC(year, month, 1))
    const monthEnd = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999))

    let totalRevenue = 0
    let totalCost = 0

    tickets.forEach((ticket) => {
      if (ticket.sales && ticket.sales.length > 0) {
        ticket.sales.forEach((sale) => {
          const saleDate = new Date(sale.saleDate)
          if (saleDate >= monthStart && saleDate <= monthEnd) {
            totalRevenue += sale.salePrice
            const costForSale = (ticket.totalPurchaseCost / ticket.quantity) * sale.quantity
            totalCost += costForSale
          }
        })
      }
    })

    return totalRevenue - totalCost
  }, [tickets])

  const handleAddDonation = async (donation: Omit<MaaserDonation, "id" | "createdAt">) => {
    await addMaaserDonation(donation)
    mutateDonations()
  }

  const handleEditDonation = async (id: string, updates: Partial<MaaserDonation>) => {
    await updateMaaserDonation(id, updates)
    mutateDonations()
  }

  const handleDeleteDonation = async (id: string) => {
    await deleteMaaserDonation(id)
    mutateDonations()
  }

  const handleAddCashBack = async (cashback: Omit<CashBack, "id" | "createdAt">) => {
    await addCashBack(cashback)
    mutateCashBacks()
  }

  const handleEditCashBack = async (id: string, updates: Partial<CashBack>) => {
    await updateCashBack(id, updates)
    mutateCashBacks()
  }

  const handleDeleteCashBack = async (id: string) => {
    await deleteCashBack(id)
    mutateCashBacks()
  }

  const handleAddExpense = async (expense: Omit<Expense, "id" | "createdAt">) => {
    console.log("[v0] handleAddExpense called with:", expense)
    try {
      await addExpense(expense)
      console.log("[v0] Expense added successfully")
      mutateExpenses()
    } catch (error) {
      console.error("[v0] Error adding expense:", error)
    }
  }

  const handleEditExpense = async (id: string, updates: Partial<Expense>) => {
    await updateExpense(id, updates)
    mutateExpenses()
  }

  const handleDeleteExpense = async (id: string) => {
    await deleteExpense(id)
    mutateExpenses()
  }

  const handleRefreshEmails = async () => {
    console.log("[v0] handleRefreshEmails called")
    try {
      const response = await fetch("/api/email/fetch-emails", { method: "POST" })
      console.log("[v0] Response status:", response.status)
      const data = await response.json()
      console.log("[v0] Response data:", data)
      if (data.success) {
        console.log("[v0] Success! Refreshing pending tickets...")
        mutatePendingTickets()
      } else {
        console.log("[v0] API returned error:", data.error)
      }
    } catch (error) {
      console.error("[v0] Error fetching emails:", error)
    }
  }

  const handleApprovePendingTicket = async (id: string, ticketData: Omit<Ticket, "id" | "createdAt" | "updatedAt">) => {
    await addTicket(ticketData)
    await rejectPendingTicket(id) // Mark as processed (using reject to remove from pending)
    mutate()
    mutatePendingTickets()
  }

  const handleRejectPendingTicket = async (id: string) => {
    await rejectPendingTicket(id)
    mutatePendingTickets()
  }

  const isGmailConfigured = true // This will be checked by the API

  // ===== Price Watch & Alerts Handlers =====

  const handleAddPriceWatch = async (watch: Omit<PriceWatch, "id" | "createdAt" | "updatedAt">) => {
    await addPriceWatch(watch)
    mutatePriceWatches()
  }

  const handleDeletePriceWatch = async (id: string) => {
    await deletePriceWatch(id)
    mutatePriceWatches()
  }

  const handleTogglePriceWatch = async (id: string, isActive: boolean) => {
    await updatePriceWatch(id, { isActive })
    mutatePriceWatches()
  }

  const handleUpdateMarketPrice = async (watchId: string, price: number) => {
    await updateMarketPrice(watchId, price)
    mutatePriceWatches()
  }

  const handleMarkAlertRead = async (id: string) => {
    await markAlertRead(id)
    mutatePriceAlerts()
  }

  const handleMarkAllAlertsRead = async () => {
    await markAllAlertsRead()
    mutatePriceAlerts()
  }

  const handleDeleteAlert = async (id: string) => {
    await deleteAlert(id)
    mutatePriceAlerts()
  }

  const handleClearAllAlerts = async () => {
    await clearAllAlerts()
    mutatePriceAlerts()
  }

  const handleRunAlertCheck = async () => {
    await evaluateAlerts(priceWatches, tickets)
    mutatePriceAlerts()
  }

  const unreadAlertCount = priceAlerts.filter((a) => !a.isRead).length

  return (
    <div className="min-h-screen bg-background">
      <Header
        onAddTicket={() => {
          setEditingTicket(null)
          setFormOpen(true)
        }}
        onImport={() => setImportOpen(true)}
        onRecordSale={() => setQuickSaleOpen(true)}
        showDashboard={showDashboard}
        onToggleDashboard={() => setShowDashboard(!showDashboard)}
        currentView={currentView}
        onViewChange={setCurrentView}
        pendingCount={pendingTickets.length}
        alertCount={unreadAlertCount}
      />

      <main className="container mx-auto px-4 py-6 space-y-6">
        {currentView === "inventory" ? (
          <>
            {showDashboard && (
              <div className="space-y-4">
                <StatsCards stats={statsByPeriod.all} statsByPeriod={statsByPeriod} />
                <MarketBreakdown tickets={tickets} />
                <MonthlyProfit tickets={tickets} />
                <ProfitCharts tickets={tickets} />
                <EventStats tickets={tickets} />
              </div>
            )}

            <FiltersBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              statusFilter={statusFilter}
              onStatusChange={setStatusFilter}
              platformFilter={platformFilter}
              onPlatformChange={setPlatformFilter}
              platforms={uniquePlatforms}
              countryFilter={countryFilter}
              onCountryChange={setCountryFilter}
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
              onClearFilters={clearFilters}
              hasActiveFilters={hasActiveFilters}
              sortBy={sortBy}
              onSortChange={setSortBy}
              upcomingDays={upcomingDays}
              onUpcomingDaysChange={setUpcomingDays}
            />

            {isLoading ? (
              <div className="flex items-center justify-center h-64 text-muted-foreground">Loading tickets...</div>
            ) : (
              <TicketTable
                tickets={filteredTickets}
                onEdit={(ticket) => {
                  setEditingTicket(ticket)
                  setFormOpen(true)
                }}
                onDuplicate={handleDuplicate}
                onDelete={handleDelete}
                onBulkDelete={handleBulkDelete}
                onBulkEdit={handleBulkEdit}
                onInlineUpdate={handleInlineUpdate}
                onRecordSale={handleRecordSale}
                venues={uniqueVenues}
                cities={uniqueCities}
                existingEvents={uniqueEvents}
                venueToCityMap={venueToCityMap}
                priceAlerts={priceAlerts}
              />
            )}
          </>
        ) : currentView === "maaser" ? (
          <MaaserPage
            donations={donations}
            monthlyProfit={currentMonthProfit}
            onAddDonation={handleAddDonation}
            onEditDonation={handleEditDonation}
            onDeleteDonation={handleDeleteDonation}
          />
        ) : currentView === "cashback" ? (
          <CashBackPage
            cashbacks={cashbacks}
            onAddCashBack={handleAddCashBack}
            onEditCashBack={handleEditCashBack}
            onDeleteCashBack={handleDeleteCashBack}
          />
        ) : currentView === "master" ? (
          <MasterPage tickets={tickets} />
        ) : currentView === "expenses" ? (
          <ExpensesPage
            expenses={expenses}
            onAddExpense={handleAddExpense}
            onEditExpense={handleEditExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        ) : currentView === "alerts" ? (
          <AlertsPage
            priceWatches={priceWatches}
            priceAlerts={priceAlerts}
            tickets={tickets}
            onAddPriceWatch={handleAddPriceWatch}
            onDeletePriceWatch={handleDeletePriceWatch}
            onTogglePriceWatch={handleTogglePriceWatch}
            onUpdateMarketPrice={handleUpdateMarketPrice}
            onMarkAlertRead={handleMarkAlertRead}
            onMarkAllAlertsRead={handleMarkAllAlertsRead}
            onDeleteAlert={handleDeleteAlert}
            onClearAllAlerts={handleClearAllAlerts}
            onRunAlertCheck={handleRunAlertCheck}
          />
        ) : (
          <PendingInventoryPage
            pendingTickets={pendingTickets}
            onApprove={handleApprovePendingTicket}
            onReject={handleRejectPendingTicket}
            onRefresh={handleRefreshEmails}
            isConfigured={isGmailConfigured}
          />
        )}
      </main>

      <TicketForm
        open={formOpen}
        onOpenChange={setFormOpen}
        ticket={editingTicket}
        onSubmit={editingTicket ? handleEditTicket : handleAddTicket}
        onSubmitBatches={handleAddBatchTickets}
        purchaseAccounts={uniqueAccounts}
        creditCards={uniqueCards}
        venues={uniqueVenues}
        cities={uniqueCities}
        existingEvents={uniqueEvents}
        venueToCityMap={venueToCityMap}
        onCancel={() => {
          setFormOpen(false)
          setEditingTicket(null)
        }}
      />

      <ImportDialog open={importOpen} onOpenChange={setImportOpen} onImport={handleImport} />

      <RecordSaleDialog
        ticket={saleTicket}
        open={saleDialogOpen}
        onOpenChange={setSaleDialogOpen}
        onSave={handleSaveSale}
      />

      <QuickSaleDialog tickets={tickets} open={quickSaleOpen} onOpenChange={setQuickSaleOpen} onSave={handleSaveSale} />
    </div>
  )
}
