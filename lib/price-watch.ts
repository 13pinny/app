import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  where,
  writeBatch,
} from "firebase/firestore"
import { db } from "./firebase"
import type { PriceWatch, PriceHistory, PriceAlert, AlertType, Ticket } from "./types"
import { DEFAULT_ALERT_THRESHOLDS } from "./types"

const PRICE_WATCHES_COLLECTION = "priceWatches"
const PRICE_HISTORY_COLLECTION = "priceHistory"
const PRICE_ALERTS_COLLECTION = "priceAlerts"

// ===== Price Watches CRUD =====

export async function getPriceWatches(): Promise<PriceWatch[]> {
  const ref = collection(db, PRICE_WATCHES_COLLECTION)
  const q = query(ref, orderBy("createdAt", "desc"))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as PriceWatch[]
}

export async function addPriceWatch(
  watch: Omit<PriceWatch, "id" | "createdAt" | "updatedAt">
): Promise<string> {
  const ref = collection(db, PRICE_WATCHES_COLLECTION)
  const now = new Date().toISOString()
  const docRef = await addDoc(ref, {
    ...watch,
    createdAt: now,
    updatedAt: now,
  })
  return docRef.id
}

export async function updatePriceWatch(
  id: string,
  updates: Partial<PriceWatch>
): Promise<void> {
  const ref = doc(db, PRICE_WATCHES_COLLECTION, id)
  await updateDoc(ref, {
    ...updates,
    updatedAt: new Date().toISOString(),
  })
}

export async function deletePriceWatch(id: string): Promise<void> {
  const ref = doc(db, PRICE_WATCHES_COLLECTION, id)
  await deleteDoc(ref)
}

// ===== Price History CRUD =====

export async function getPriceHistory(priceWatchId: string): Promise<PriceHistory[]> {
  const ref = collection(db, PRICE_HISTORY_COLLECTION)
  const q = query(ref, where("priceWatchId", "==", priceWatchId), orderBy("recordedAt", "desc"))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as PriceHistory[]
}

export async function addPriceHistory(
  entry: Omit<PriceHistory, "id">
): Promise<string> {
  const ref = collection(db, PRICE_HISTORY_COLLECTION)
  const docRef = await addDoc(ref, entry)
  return docRef.id
}

// ===== Price Alerts CRUD =====

export async function getPriceAlerts(): Promise<PriceAlert[]> {
  const ref = collection(db, PRICE_ALERTS_COLLECTION)
  const q = query(ref, orderBy("createdAt", "desc"))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as PriceAlert[]
}

export async function markAlertRead(id: string): Promise<void> {
  const ref = doc(db, PRICE_ALERTS_COLLECTION, id)
  await updateDoc(ref, { isRead: true })
}

export async function markAllAlertsRead(): Promise<void> {
  const alerts = await getPriceAlerts()
  const unread = alerts.filter((a) => !a.isRead)
  if (unread.length === 0) return

  const batch = writeBatch(db)
  unread.forEach((alert) => {
    const ref = doc(db, PRICE_ALERTS_COLLECTION, alert.id)
    batch.update(ref, { isRead: true })
  })
  await batch.commit()
}

export async function deleteAlert(id: string): Promise<void> {
  const ref = doc(db, PRICE_ALERTS_COLLECTION, id)
  await deleteDoc(ref)
}

export async function clearAllAlerts(): Promise<void> {
  const alerts = await getPriceAlerts()
  const batch = writeBatch(db)
  alerts.forEach((alert) => {
    const ref = doc(db, PRICE_ALERTS_COLLECTION, alert.id)
    batch.delete(ref)
  })
  await batch.commit()
}

// ===== Alert Rules Engine =====

async function createAlert(
  alert: Omit<PriceAlert, "id" | "createdAt">
): Promise<string> {
  const ref = collection(db, PRICE_ALERTS_COLLECTION)
  const docRef = await addDoc(ref, {
    ...alert,
    createdAt: new Date().toISOString(),
  })
  return docRef.id
}

export async function evaluateAlerts(
  watches: PriceWatch[],
  tickets: Ticket[],
  thresholds = DEFAULT_ALERT_THRESHOLDS
): Promise<PriceAlert[]> {
  const newAlerts: PriceAlert[] = []
  const now = new Date()

  for (const watch of watches) {
    if (!watch.isActive) continue

    const ticket = tickets.find((t) => t.id === watch.ticketId)
    if (!ticket) continue

    // Skip sold tickets
    if (ticket.status === "sold") continue

    const listingPrice = ticket.listingPrice
    const marketPrice = watch.marketPrice

    if (marketPrice > 0 && listingPrice > 0) {
      // Check underpriced: listed significantly below market
      const underpricedThreshold = marketPrice * (1 - thresholds.underpricedPercent / 100)
      if (listingPrice < underpricedThreshold) {
        const pctBelow = Math.round(((marketPrice - listingPrice) / marketPrice) * 100)
        const alert: Omit<PriceAlert, "id" | "createdAt"> = {
          priceWatchId: watch.id,
          ticketId: ticket.id,
          type: "underpriced",
          message: `${ticket.eventName} is listed ${pctBelow}% below market price ($${listingPrice} vs $${marketPrice})`,
          severity: pctBelow > 25 ? "critical" : "warning",
          isRead: false,
          metadata: { listingPrice, marketPrice, percentBelow: pctBelow },
        }
        const id = await createAlert(alert)
        newAlerts.push({ ...alert, id, createdAt: new Date().toISOString() })
      }

      // Check overpriced: listed significantly above market
      const overpricedThreshold = marketPrice * (1 + thresholds.overpricedPercent / 100)
      if (listingPrice > overpricedThreshold) {
        const pctAbove = Math.round(((listingPrice - marketPrice) / marketPrice) * 100)
        const alert: Omit<PriceAlert, "id" | "createdAt"> = {
          priceWatchId: watch.id,
          ticketId: ticket.id,
          type: "overpriced",
          message: `${ticket.eventName} is listed ${pctAbove}% above market price ($${listingPrice} vs $${marketPrice})`,
          severity: "info",
          isRead: false,
          metadata: { listingPrice, marketPrice, percentAbove: pctAbove },
        }
        const id = await createAlert(alert)
        newAlerts.push({ ...alert, id, createdAt: new Date().toISOString() })
      }
    }

    // Check price drop / spike (compare to last history entry)
    const history = await getPriceHistory(watch.id)
    if (history.length >= 2) {
      const latest = history[0].price
      const previous = history[1].price

      if (previous > 0) {
        const changePercent = ((latest - previous) / previous) * 100

        // Price drop
        if (changePercent < -thresholds.priceDropPercent) {
          const alert: Omit<PriceAlert, "id" | "createdAt"> = {
            priceWatchId: watch.id,
            ticketId: ticket.id,
            type: "price_drop",
            message: `Market price for ${ticket.eventName} dropped ${Math.abs(Math.round(changePercent))}% ($${previous} -> $${latest})`,
            severity: Math.abs(changePercent) > 20 ? "critical" : "warning",
            isRead: false,
            metadata: { previousPrice: previous, currentPrice: latest, changePercent },
          }
          const id = await createAlert(alert)
          newAlerts.push({ ...alert, id, createdAt: new Date().toISOString() })
        }

        // Price spike
        if (changePercent > thresholds.priceSpikePercent) {
          const alert: Omit<PriceAlert, "id" | "createdAt"> = {
            priceWatchId: watch.id,
            ticketId: ticket.id,
            type: "price_spike",
            message: `Market price for ${ticket.eventName} spiked ${Math.round(changePercent)}% ($${previous} -> $${latest})`,
            severity: "info",
            isRead: false,
            metadata: { previousPrice: previous, currentPrice: latest, changePercent },
          }
          const id = await createAlert(alert)
          newAlerts.push({ ...alert, id, createdAt: new Date().toISOString() })
        }
      }
    }

    // Check stale listing
    if (watch.lastChecked) {
      const lastChecked = new Date(watch.lastChecked)
      const daysSinceCheck = Math.floor((now.getTime() - lastChecked.getTime()) / (1000 * 60 * 60 * 24))

      if (daysSinceCheck >= thresholds.staleDays) {
        const alert: Omit<PriceAlert, "id" | "createdAt"> = {
          priceWatchId: watch.id,
          ticketId: ticket.id,
          type: "stale_listing",
          message: `${ticket.eventName} listing hasn't been checked in ${daysSinceCheck} days`,
          severity: "warning",
          isRead: false,
          metadata: { daysSinceCheck, lastChecked: watch.lastChecked },
        }
        const id = await createAlert(alert)
        newAlerts.push({ ...alert, id, createdAt: new Date().toISOString() })
      }
    }

    // Check event approaching
    if (ticket.eventDate) {
      const eventDate = new Date(ticket.eventDate)
      const daysUntilEvent = Math.floor((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

      if (daysUntilEvent > 0 && daysUntilEvent <= thresholds.eventApproachingDays) {
        const alert: Omit<PriceAlert, "id" | "createdAt"> = {
          priceWatchId: watch.id,
          ticketId: ticket.id,
          type: "event_approaching",
          message: `${ticket.eventName} is in ${daysUntilEvent} day${daysUntilEvent === 1 ? "" : "s"} - review pricing`,
          severity: daysUntilEvent <= 2 ? "critical" : "warning",
          isRead: false,
          metadata: { daysUntilEvent, eventDate: ticket.eventDate },
        }
        const id = await createAlert(alert)
        newAlerts.push({ ...alert, id, createdAt: new Date().toISOString() })
      }
    }
  }

  return newAlerts
}

// ===== Update Market Price =====

export async function updateMarketPrice(
  watchId: string,
  newPrice: number
): Promise<void> {
  // Update the watch
  await updatePriceWatch(watchId, {
    marketPrice: newPrice,
    lastChecked: new Date().toISOString(),
  })

  // Record in history
  await addPriceHistory({
    priceWatchId: watchId,
    price: newPrice,
    recordedAt: new Date().toISOString(),
  })
}
