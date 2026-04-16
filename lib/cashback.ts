import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy } from "firebase/firestore"
import { db } from "./firebase"
import type { CashBack } from "./types"

const COLLECTION_NAME = "cashbacks"

export async function getCashBacks(): Promise<CashBack[]> {
  const cashbacksRef = collection(db, COLLECTION_NAME)
  const q = query(cashbacksRef, orderBy("createdAt", "desc"))
  const snapshot = await getDocs(q)

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as CashBack[]
}

export async function addCashBack(cashback: Omit<CashBack, "id" | "createdAt">): Promise<string> {
  const cashbacksRef = collection(db, COLLECTION_NAME)
  const now = new Date().toISOString()

  const docRef = await addDoc(cashbacksRef, {
    ...cashback,
    createdAt: now,
  })

  return docRef.id
}

export async function updateCashBack(id: string, updates: Partial<CashBack>): Promise<void> {
  const cashbackRef = doc(db, COLLECTION_NAME, id)
  await updateDoc(cashbackRef, updates)
}

export async function deleteCashBack(id: string): Promise<void> {
  const cashbackRef = doc(db, COLLECTION_NAME, id)
  await deleteDoc(cashbackRef)
}
