import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy, writeBatch } from "firebase/firestore"
import { db } from "./firebase"
import type { Ticket, Currency } from "./types"
export { PURCHASE_PLATFORMS, LISTING_PLATFORMS, STATUS_OPTIONS } from "./types"

const COLLECTION_NAME = "tickets"

export async function getTickets(): Promise<Ticket[]> {
  const ticketsRef = collection(db, COLLECTION_NAME)
  const q = query(ticketsRef, orderBy("createdAt", "desc"))
  const snapshot = await getDocs(q)

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Ticket[]
}

export async function addTicket(ticket: Omit<Ticket, "id" | "createdAt" | "updatedAt">): Promise<string> {
  console.log("[v0] addTicket called with:", ticket)
  try {
    const ticketsRef = collection(db, COLLECTION_NAME)
    const now = new Date().toISOString()

    const docRef = await addDoc(ticketsRef, {
      ...ticket,
      createdAt: now,
      updatedAt: now,
    })

    console.log("[v0] Ticket added with id:", docRef.id)
    return docRef.id
  } catch (error) {
    console.error("[v0] Error in addTicket:", error)
    throw error
  }
}

export async function updateTicket(id: string, updates: Partial<Ticket>): Promise<void> {
  const ticketRef = doc(db, COLLECTION_NAME, id)
  await updateDoc(ticketRef, {
    ...updates,
    updatedAt: new Date().toISOString(),
  })
}

export async function deleteTicket(id: string): Promise<void> {
  const ticketRef = doc(db, COLLECTION_NAME, id)
  await deleteDoc(ticketRef)
}

export async function deleteMultipleTickets(ids: string[]): Promise<void> {
  const batch = writeBatch(db)
  ids.forEach((id) => {
    const ticketRef = doc(db, COLLECTION_NAME, id)
    batch.delete(ticketRef)
  })
  await batch.commit()
}

export async function updateMultipleTickets(ids: string[], updates: Partial<Ticket>): Promise<void> {
  const batch = writeBatch(db)
  const now = new Date().toISOString()

  ids.forEach((id) => {
    const ticketRef = doc(db, COLLECTION_NAME, id)
    batch.update(ticketRef, {
      ...updates,
      updatedAt: now,
    })
  })

  await batch.commit()
}

export async function duplicateTicket(ticket: Ticket): Promise<string> {
  const { id, createdAt, updatedAt, ...ticketData } = ticket
  return addTicket(ticketData)
}

export function calculateProfit(ticket: Ticket): number {
  if ((ticket.status !== "sold" && ticket.status !== "partial") || !ticket.soldPrice) return 0

  const soldCount = ticket.soldCount || ticket.quantity
  const costPerTicket = ticket.totalPurchaseCost / ticket.quantity
  const soldTicketsCost = costPerTicket * soldCount

  return ticket.soldPrice - soldTicketsCost
}

export function calculateROI(ticket: Ticket): number {
  const profit = calculateProfit(ticket)
  const soldCount = ticket.soldCount || ticket.quantity
  const costPerTicket = ticket.totalPurchaseCost / ticket.quantity
  const soldTicketsCost = costPerTicket * soldCount

  if (soldTicketsCost === 0) return 0
  return (profit / soldTicketsCost) * 100
}

export function formatCurrency(value: number, currency: Currency = "USD"): string {
  return new Intl.NumberFormat(currency === "ILS" ? "he-IL" : "en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function createEmptyTicket(): Omit<Ticket, "id" | "createdAt" | "updatedAt"> {
  return {
    eventName: "",
    eventDate: "",
    venue: "",
    city: "",
    country: "US",
    section: "",
    row: "",
    seatNumbers: "",
    quantity: 1,
    purchasePlatform: "",
    purchaseAccount: "",
    creditCard: "",
    purchaseDate: new Date().toISOString().split("T")[0],
    costPerTicket: 0,
    totalPurchaseCost: 0,
    isSecondaryPurchase: false,
    secondaryPlatform: "",
    listingPlatform: "",
    listingPrice: 0,
    soldPrice: 0,
    saleDate: "",
    sellerFees: 0,
    currency: "USD",
    status: "held",
    notes: "",
    sales: [],
    soldCount: 0,
  }
}

export async function addMultipleTickets(tickets: Omit<Ticket, "id" | "createdAt" | "updatedAt">[]): Promise<void> {
  const batch = writeBatch(db)
  const ticketsRef = collection(db, COLLECTION_NAME)
  const now = new Date().toISOString()

  for (const ticket of tickets) {
    const docRef = doc(ticketsRef)
    batch.set(docRef, {
      ...ticket,
      createdAt: now,
      updatedAt: now,
    })
  }

  await batch.commit()
}
