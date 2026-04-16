import { initializeApp, getApps } from "firebase/app"
import { getFirestore } from "firebase/firestore"
import { getAnalytics, isSupported } from "firebase/analytics"

const firebaseConfig = {
  apiKey: "AIzaSyCWaAYQLHhc4e_h2G7Cvm6cd6S9oO6cO7g",
  authDomain: "jerujam.firebaseapp.com",
  projectId: "jerujam",
  storageBucket: "jerujam.firebasestorage.app",
  messagingSenderId: "34596613875",
  appId: "1:34596613875:web:3a6f97fc49d7e7458d9186",
  measurementId: "G-SYD17YHH7P",
}

// Initialize Firebase (singleton pattern)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
const db = getFirestore(app)

// Initialize Analytics only on client side
let analytics: ReturnType<typeof getAnalytics> | null = null
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app)
    }
  })
}

export { app, db, analytics }
