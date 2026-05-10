import { create } from "zustand";
import { persist } from "zustand/middleware";

export type PaymentStatus = "idle" | "loading" | "pending" | "paid" | "success" | "expired" | "cancel" | "error";
export type AppView = "form" | "check" | "payment" | "success" | "expired" | "admin";
export type CountryCode = "ID" | "MY";

export interface PaymentData {
  transactionId: string;
  originalAmount: number;
  totalAmount: number;
  uniqueNominal: number;
  adminFee: number;
  useUniqueCode: boolean;
  packageIds: string[];
  expiredInMinutes: number;
  qrType: string;
  paymentMethod: string;
  useQris: boolean;
  qr_string: string;
  status: string;
  expiredAt?: string;
  country?: string;
  currency?: string;
  displayAmount?: number;
  message?: string;
}

export interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
  productName: string;
}

// Currency configuration per country
export const COUNTRY_CONFIG: Record<CountryCode, {
  label: string;
  currency: string;
  locale: string;
  flag: string;
  phonePlaceholder: string;
  phonePrefix: string;
  phoneRegex: RegExp;
  whatsappNumber: string;
}> = {
  ID: {
    label: "Indonesia",
    currency: "IDR",
    locale: "id-ID",
    flag: "\uD83C\uDDEE\uD83C\uDDE9",
    phonePlaceholder: "08xxxxxxxxxx",
    phonePrefix: "08",
    phoneRegex: /^08[0-9]{6,11}$/,
    whatsappNumber: "6283856801224",
  },
  MY: {
    label: "Malaysia",
    currency: "MYR",
    locale: "ms-MY",
    flag: "\uD83C\uDDF2\uD83C\uDDFE",
    phonePlaceholder: "+60xxxxxxxxxx",
    phonePrefix: "+60",
    phoneRegex: /^\+60[0-9]{7,10}$/,
    whatsappNumber: "6283856801224",
  },
};

// Approximate exchange rate IDR -> MYR (1 MYR ~ 3,400 IDR)
export const EXCHANGE_RATE_IDR_TO_MYR = 3400;

interface UpinPayState {
  view: AppView;
  setView: (view: AppView) => void;
  status: PaymentStatus;
  setStatus: (status: PaymentStatus) => void;
  paymentData: PaymentData | null;
  setPaymentData: (data: PaymentData | null) => void;
  customerInfo: CustomerInfo;
  setCustomerInfo: (info: Partial<CustomerInfo>) => void;
  amount: number;
  setAmount: (amount: number) => void;
  selectedMethod: string;
  setSelectedMethod: (method: string) => void;
  isPolling: boolean;
  setIsPolling: (polling: boolean) => void;
  error: string | null;
  setError: (error: string | null) => void;
  country: CountryCode;
  setCountry: (country: CountryCode) => void;
  reset: () => void;
}

const defaultCustomerInfo: CustomerInfo = {
  name: "",
  email: "",
  phone: "",
  productName: "Top Up Digital",
};

export const useUpinPayStore = create<UpinPayState>()(
  persist(
    (set) => ({
      view: "form",
      setView: (view) => set({ view }),

      status: "idle",
      setStatus: (status) => set({ status }),

      paymentData: null,
      setPaymentData: (paymentData) => set({ paymentData }),

      customerInfo: defaultCustomerInfo,
      setCustomerInfo: (info) =>
        set((state) => ({ customerInfo: { ...state.customerInfo, ...info } })),

      amount: 10000,
      setAmount: (amount) => set({ amount }),

      selectedMethod: "QRIS",
      setSelectedMethod: (selectedMethod) => set({ selectedMethod }),

      isPolling: false,
      setIsPolling: (isPolling) => set({ isPolling }),

      error: null,
      setError: (error) => set({ error }),

      country: "ID",
      setCountry: (country) => set({ country }),

      reset: () =>
        set({
          view: "form",
          status: "idle",
          paymentData: null,
          customerInfo: defaultCustomerInfo,
          amount: 10000,
          selectedMethod: "QRIS",
          isPolling: false,
          error: null,
          // Keep country selection on reset
        }),
    }),
    {
      name: "upinpay-store",
      partialize: (state) => ({
        view: state.view,
        paymentData: state.paymentData,
        customerInfo: state.customerInfo,
        amount: state.amount,
        selectedMethod: state.selectedMethod,
        country: state.country,
        status: state.status,
      }),
    }
  )
);
