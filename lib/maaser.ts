import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy } from "firebase/firestore"
import { db } from "./firebase"
import type { MaaserDonation } from "./types"

const COLLECTION_NAME = "maaser_donations"

export async function getMaaserDonations(): Promise<MaaserDonation[]> {
  const donationsRef = collection(db, COLLECTION_NAME)
  const q = query(donationsRef, orderBy("createdAt", "desc"))
  const snapshot = await getDocs(q)

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as MaaserDonation[]
}

export async function addMaaserDonation(donation: Omit<MaaserDonation, "id" | "createdAt">): Promise<string> {
  const donationsRef = collection(db, COLLECTION_NAME)
  const now = new Date().toISOString()

  const docRef = await addDoc(donationsRef, {
    ...donation,
    createdAt: now,
  })

  return docRef.id
}

export async function updateMaaserDonation(id: string, updates: Partial<MaaserDonation>): Promise<void> {
  const donationRef = doc(db, COLLECTION_NAME, id)
  await updateDoc(donationRef, updates)
}

export async function deleteMaaserDonation(id: string): Promise<void> {
  const donationRef = doc(db, COLLECTION_NAME, id)
  await deleteDoc(donationRef)
}
