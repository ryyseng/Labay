// ============================================
// UpinPay - Transaction Model (MongoDB / Mongoose)
// Stores all QRIS payment transactions
// ============================================

import mongoose, { Schema, type Document } from "mongoose";

export interface ITransaction extends Document {
  transactionId: string;
  customerName: string;
  customerPhone: string;
  amount: number;
  totalAmount: number;
  uniqueNominal: number;
  adminFee: number;
  qrString: string;
  status: "pending" | "paid" | "success" | "expired" | "cancel";
  paymentMethod: string;
  country: string;
  currency: string;
  expiredAt?: Date;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customerName: {
      type: String,
      default: "Anonim",
    },
    customerPhone: {
      type: String,
      default: "",
      index: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    uniqueNominal: {
      type: Number,
      default: 0,
    },
    adminFee: {
      type: Number,
      default: 0,
    },
    qrString: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "paid", "success", "expired", "cancel"],
      default: "pending",
      index: true,
    },
    paymentMethod: {
      type: String,
      default: "QRIS V1",
    },
    country: {
      type: String,
      default: "ID",
      index: true,
    },
    currency: {
      type: String,
      default: "IDR",
    },
    expiredAt: {
      type: Date,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // auto createdAt + updatedAt
    collection: "transactions",
  }
);

// Compound indexes for common queries
TransactionSchema.index({ status: 1, createdAt: -1 });
TransactionSchema.index({ customerPhone: 1, status: 1 });

// Prevent model overwrite on hot reload
const Transaction =
  mongoose.models.Transaction ||
  mongoose.model<ITransaction>("Transaction", TransactionSchema);

export default Transaction;
