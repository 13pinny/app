import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc } from "firebase/firestore"
import { db } from "./firebase"
import type { Expense } from "./types"

const COLLECTION_NAME = "expenses"

export async function getExpenses(): Promise<Expense[]> {
  try {
    const expensesRef = collection(db, COLLECTION_NAME)
    const snapshot = await getDocs(expensesRef)

    const expenses = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    })) as Expense[]

    // Sort by createdAt descending in memory
    return expenses.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  } catch (error) {
    console.error("[v0] Error getting expenses:", error)
    return []
  }
}

export async function addExpense(expense: Omit<Expense, "id" | "createdAt">): Promise<string> {
  const expensesRef = collection(db, COLLECTION_NAME)
  const now = new Date().toISOString()

  const docRef = await addDoc(expensesRef, {
    ...expense,
    createdAt: now,
  })

  return docRef.id
}

export async function updateExpense(id: string, updates: Partial<Expense>): Promise<void> {
  const expenseRef = doc(db, COLLECTION_NAME, id)
  await updateDoc(expenseRef, updates)
}

export async function deleteExpense(id: string): Promise<void> {
  const expenseRef = doc(db, COLLECTION_NAME, id)
  await deleteDoc(expenseRef)
}
