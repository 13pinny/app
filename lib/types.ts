export type TicketStatus = "not_listed" | "dt" | "viagogo" | "lysted" | "sold" | "partial" | "unsold" | "other"

export type TimePeriod = "day" | "week" | "month" | "all"

export type Currency = "USD" | "ILS"

export type MarketRegion = "US" | "IL"

export interface Ticket {
  id: string
  // Event Info
  eventName: string
  eventDate: string
  venue: string
  city: string
  country: string
  // Seat Info
  section: string
  row: string
  seatNumbers: string
  quantity: number
  // Purchase Details
  purchasePlatform: string
  purchaseAccount: string
  creditCard: string
  purchaseDate: string
  costPerTicket: number
  totalPurchaseCost: number
  isSecondaryPurchase?: boolean
  secondaryPlatform?: string
  // Listing & Sales
  listingPlatform: string
  listingPrice: number
  soldPrice: number
  saleDate: string
  sellerFees: number
  // Currency
  currency: Currency
  // Tracking
  status: TicketStatus
  notes: string
  // Auto-calculated (computed on client)
  profit?: number
  roi?: number
  // Metadata
  createdAt: string
  updatedAt: string
  sales: Sale[]
  soldCount: number
}

export function getMarketForCountry(country: string): MarketRegion {
  if (country === "IL") return "IL"
  return "US"
}

export function getCurrencyForCountry(country: string): Currency {
  if (country === "IL") return "ILS"
  return "USD"
}

export interface Sale {
  id: string
  quantity: number
  salePrice: number
  platform: string
  saleDate: string
  createdAt: string
}

export interface TicketBatch {
  id: string
  purchaseAccount: string
  creditCard: string
  costPerTicket: number
  quantity: number
  section: string
  row: string
  seatNumbers: string
}

export interface DashboardStats {
  totalInventoryValue: number
  totalCashInvested: number
  totalSales: number
  netProfit: number
  openExposure: number
  ticketCount: number
  soldCount: number
  listedCount: number
  heldCount: number
}

export const PURCHASE_PLATFORMS = [
  "Ticketmaster",
  "AXS",
  "Dice",
  "Tixer",
  "StubHub",
  "SeatGeek",
  "Tickpic",
  "Vivid Seats",
  "Gametime",
  "Kupat",
  "Zappa",
  "Ticketmaster IL",
  "Tikchak",
  "Other",
]

export const LISTING_PLATFORMS = ["Diamond Tickets", "viagogo", "Lysted", "JJT", "CrowdVolt", "Other"]

export const SECONDARY_PURCHASE_PLATFORMS = ["TickPick", "Stubhub", "Viagogo", "SeatGeek", "Vivid", "Other"]

export const FEE_OPTIONS = [
  { value: "0", label: "No Fee (0%)" },
  { value: "3", label: "3%" },
  { value: "5", label: "5%" },
  { value: "8", label: "8%" },
  { value: "10", label: "10%" },
  { value: "custom", label: "Other" },
]

export const DEFAULT_PURCHASE_ACCOUNTS = [
  "13pinny@gmail.com",
  "esonneschine@gmail.com",
  "pbtsign@gmail.com",
  "naavabrach@gmail.com",
]

export const STATUS_OPTIONS: { value: TicketStatus; label: string }[] = [
  { value: "not_listed", label: "Not Listed" },
  { value: "dt", label: "DT" },
  { value: "viagogo", label: "viagogo" },
  { value: "lysted", label: "Lysted" },
  { value: "sold", label: "Sold" },
  { value: "partial", label: "Partially Sold" },
  { value: "unsold", label: "Not Sold" },
  { value: "other", label: "Other" },
]

export const COUNTRY_OPTIONS = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "IL", label: "Israel" },
]

export interface MaaserDonation {
  id: string
  amount: number
  recipient: string
  date: string
  taxDeductible: boolean
  notes?: string
  createdAt: string
}

export interface CashBack {
  id: string
  card: "Savor" | "Spark"
  amount: number
  date: string
  notes?: string
  createdAt: string
}

export interface Expense {
  id: string
  category: string
  description: string
  amount: number
  date: string
  vendor?: string
  notes?: string
  createdAt: string
}

export const EXPENSE_CATEGORIES = [
  "Software & Tools",
  "Travel",
  "Phone & Internet",
  "Marketing",
  "Office Supplies",
  "Fees & Commissions",
  "Professional Services",
  "Other",
]

export interface PendingTicket {
  id: string
  // Parsed from email
  eventName: string
  eventDate: string
  venue: string
  city: string
  section: string
  row: string
  seatNumbers: string
  quantity: number
  costPerTicket: number
  totalCost: number
  purchaseDate: string
  confirmationNumber: string
  // Email metadata
  emailId: string
  emailSubject: string
  emailDate: string
  rawEmailSnippet: string
  // Status
  status: "pending" | "approved" | "rejected"
  createdAt: string
  updatedAt: string
}

// ===== Price Watch & Alerts =====

export type AlertType = "underpriced" | "overpriced" | "price_drop" | "price_spike" | "stale_listing" | "event_approaching"

export interface PriceWatch {
  id: string
  ticketId: string
  eventName: string
  section: string
  row: string
  marketPrice: number
  lastChecked: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface PriceHistory {
  id: string
  priceWatchId: string
  price: number
  recordedAt: string
}

export interface PriceAlert {
  id: string
  priceWatchId: string
  ticketId: string
  type: AlertType
  message: string
  severity: "info" | "warning" | "critical"
  isRead: boolean
  createdAt: string
  metadata?: Record<string, any>
}

export const DEFAULT_ALERT_THRESHOLDS = {
  underpricedPercent: 15,   // Alert if listed >15% below market
  overpricedPercent: 25,    // Alert if listed >25% above market
  priceDropPercent: 10,     // Alert if market drops >10%
  priceSpikePercent: 15,    // Alert if market spikes >15%
  staleDays: 14,            // Alert if listing unchanged >14 days
  eventApproachingDays: 7,  // Alert if event is within 7 days
}
