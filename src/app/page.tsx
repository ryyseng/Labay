'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/components/store'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import HomePage from '@/components/HomePage'
import PaymentPage from '@/components/PaymentPage'
import CheckTransactionPage from '@/components/CheckTransactionPage'
import AdminPanel from '@/components/AdminPanel'
import PurchaseDialog from '@/components/PurchaseDialog'
import { AnimatePresence, motion } from 'framer-motion'

export default function Home() {
  const { page, seeded, setSeeded } = useAppStore()
  const [initialized, setInitialized] = useState(false)

  // Seed database on first load
  useEffect(() => {
    if (seeded) {
      setInitialized(true)
      return
    }

    const seedDb = async () => {
      try {
        await fetch('/api/seed', { method: 'POST' })
      } catch {
        // Ignore errors - might already be seeded
      } finally {
        setSeeded(true)
        setInitialized(true)
      }
    }

    seedDb()
  }, [seeded, setSeeded])

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-10 w-10 mx-auto rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold animate-pulse">
            A
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Memuat...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          {page === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <HomePage />
            </motion.div>
          )}
          {page === 'payment' && (
            <motion.div
              key="payment"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <PaymentPage />
            </motion.div>
          )}
          {page === 'check' && (
            <motion.div
              key="check"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <CheckTransactionPage />
            </motion.div>
          )}
          {page === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <AdminPanel />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <Footer />
      <PurchaseDialog />
    </div>
  )
}
