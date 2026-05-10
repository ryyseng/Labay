// ============================================
// UpinPay - Settings Model (MongoDB / Mongoose)
// Stores admin-configurable settings
// Supports: payment, telegram, whatsapp, branding, slogan, music
// ============================================

import mongoose, { Schema, type Document } from "mongoose";

export interface ISettings extends Document {
  key: string;
  value: string;
  group: string;
  label: string;
  updatedAt: Date;
}

const SettingsSchema = new Schema<ISettings>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    value: {
      type: String,
      default: "",
    },
    group: {
      type: String,
      default: "general",
    },
    label: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
    collection: "settings",
  }
);

// Prevent model overwrite on hot reload
const Settings =
  mongoose.models.Settings ||
  mongoose.model<ISettings>("Settings", SettingsSchema);

export default Settings;
