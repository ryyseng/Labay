'use client'

import { create } from 'zustand'

type Page = 'home' | 'payment' | 'check' | 'admin'

interface PaymentData {
  invoice: string
  qrUrl: string
  amount: number
  productName?: string
  status?: string
}

interface AppState {
  page: Page
  setPage: (page: Page) => void
  selectedProduct: any | null
  setSelectedProduct: (product: any | null) => void
  purchaseDialogOpen: boolean
  setPurchaseDialogOpen: (open: boolean) => void
  paymentData: PaymentData | null
  setPaymentData: (data: PaymentData | null) => void
  adminToken: string | null
  setAdminToken: (token: string | null) => void
  adminPage: string
  setAdminPage: (page: string) => void
  categoryFilter: string | null
  setCategoryFilter: (id: string | null) => void
  seeded: boolean
  setSeeded: (seeded: boolean) => void
}

export const useAppStore = create<AppState>((set) => ({
  page: 'home',
  setPage: (page) => set({ page }),
  selectedProduct: null,
  setSelectedProduct: (product) => set({ selectedProduct: product }),
  purchaseDialogOpen: false,
  setPurchaseDialogOpen: (open) => set({ purchaseDialogOpen: open }),
  paymentData: null,
  setPaymentData: (data) => set({ paymentData: data }),
  adminToken: null,
  setAdminToken: (token) => set({ adminToken: token }),
  adminPage: 'dashboard',
  setAdminPage: (page) => set({ adminPage: page }),
  categoryFilter: null,
  setCategoryFilter: (id) => set({ categoryFilter: id }),
  seeded: false,
  setSeeded: (seeded) => set({ seeded }),
}))
