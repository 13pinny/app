import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, where } from "firebase/firestore"
import { db } from "./firebase"
import type { PendingTicket } from "./types"

const COLLECTION_NAME = "pendingTickets"

export async function getPendingTickets(): Promise<PendingTicket[]> {
  const pendingRef = collection(db, COLLECTION_NAME)
  const q = query(pendingRef, where("status", "==", "pending"))
  const snapshot = await getDocs(q)

  const tickets = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  })) as PendingTicket[]

  // Sort by createdAt descending
  return tickets.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
}

export async function getAllPendingTickets(): Promise<PendingTicket[]> {
  const pendingRef = collection(db, COLLECTION_NAME)
  const snapshot = await getDocs(pendingRef)

  const tickets = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  })) as PendingTicket[]

  return tickets.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
}

export async function addPendingTicket(ticket: Omit<PendingTicket, "id" | "createdAt" | "updatedAt">): Promise<string> {
  const pendingRef = collection(db, COLLECTION_NAME)
  const now = new Date().toISOString()

  const docRef = await addDoc(pendingRef, {
    ...ticket,
    createdAt: now,
    updatedAt: now,
  })

  return docRef.id
}

export async function updatePendingTicket(id: string, updates: Partial<PendingTicket>): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, id)
  await updateDoc(docRef, {
    ...updates,
    updatedAt: new Date().toISOString(),
  })
}

export async function deletePendingTicket(id: string): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, id)
  await deleteDoc(docRef)
}

export async function approvePendingTicket(id: string): Promise<void> {
  await updatePendingTicket(id, { status: "approved" })
}

export async function rejectPendingTicket(id: string): Promise<void> {
  await updatePendingTicket(id, { status: "rejected" })
}

export async function checkEmailAlreadyProcessed(emailId: string): Promise<boolean> {
  const pendingRef = collection(db, COLLECTION_NAME)
  const q = query(pendingRef, where("emailId", "==", emailId))
  const snapshot = await getDocs(q)
  return !snapshot.empty
}
