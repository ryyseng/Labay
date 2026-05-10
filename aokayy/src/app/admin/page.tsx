"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useUpinPayStore } from "@/lib/store";
import {
  Shield,
  Copy,
  Check,
  Download,
  RefreshCw,
  Clock,
  QrCode,
  MessageCircle,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Banknote,
  Loader2,
  Phone,
  User,
  Timer,
  Search,
  Eye,
  FileText,
  Home,
  MoreVertical,
  Globe,
  ExternalLink,
  Sun,
  Moon,
  CloudRain,
  Skull,
  X,
  Lock,
  Settings as SettingsIcon,
  BarChart3,
  Send,
  Database,
  Palette,
  CreditCard,
  LogOut,
  Save,
  Info,
  Music,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Menu,
  Upload,
  ImageIcon,
} from "lucide-react";

// Logo URL from env (fallback to /upinpay-logo.png)
const LOGO_URL = process.env.NEXT_PUBLIC_LOGO_URL || "/upinpay-logo.png";

/* ============================================================
   ADMIN PANEL — Setting Input Component
   ============================================================ */

function SettingInput({ label, value, onChange, placeholder, type = "text" }: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="font-baloo text-xs font-bold text-foreground">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || label}
        className="w-full px-3 py-2.5 rounded-xl border-2 border-border bg-muted font-poppins text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#F97316] transition-colors"
      />
    </div>
  );
}

/* ============================================================
   UPLOAD BUTTON — File upload helper
   ============================================================ */

function UploadButton({ onUpload, accept = "image/*" }: { onUpload: (url: string) => void; accept?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success && data.url) {
        onUpload(data.url);
      }
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <>
      <input ref={inputRef} type="file" accept={accept} onChange={handleFileChange} className="hidden" />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="neo-card-sm px-3 py-1.5 bg-[#4CAF50] text-white font-baloo text-[10px] font-bold flex items-center gap-1 disabled:opacity-50 shrink-0"
      >
        {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
        {uploading ? "Uploading..." : "Upload"}
      </button>
    </>
  );
}

/* ============================================================
   SETTING INPUT WITH UPLOAD — URL input + Upload button combo
   ============================================================ */

function SettingInputWithUpload({ label, value, onChange, placeholder, accept = "image/*" }: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  accept?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="font-baloo text-xs font-bold text-foreground">{label}</label>
      <div className="flex gap-2 items-center">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || label}
          className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border-2 border-border bg-muted font-poppins text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#F97316] transition-colors"
        />
        <UploadButton onUpload={onChange} accept={accept} />
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN LOCK SCREEN
   ============================================================ */

function AdminLockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (data.success) {
        onUnlock();
      } else {
        setError(data.message || "Password salah!");
      }
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-lg mx-auto px-4 py-8 flex flex-col items-center">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-[3px] border-border bg-[#F97316] flex items-center justify-center shadow-[4px_4px_0px_var(--neo-shadow)] mb-4"
        >
          <Lock className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
        </motion.div>

        <h2 className="font-baloo text-2xl font-bold text-foreground text-center mb-1">Admin Panel</h2>
        <p className="font-poppins text-xs text-muted-foreground text-center mb-6">Masukkan password untuk mengakses admin panel</p>

        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
          <div className="neo-card bg-card p-4">
            <label className="font-baloo text-sm font-bold text-foreground block mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password admin..."
              className="w-full px-4 py-3 rounded-xl border-2 border-border bg-muted font-poppins text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#F97316] transition-colors"
              autoFocus
            />
            {error && (
              <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                className="font-poppins text-xs text-red-500 mt-2 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {error}
              </motion.p>
            )}
          </div>

          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit"
            disabled={loading}
            className="w-full neo-btn bg-gradient-to-r from-[#F97316] to-amber-400 text-white py-3.5 font-baloo text-base font-bold flex items-center justify-center gap-2 disabled:opacity-50">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Lock className="w-5 h-5" />}
            {loading ? "Memverifikasi..." : "Masuk"}
          </motion.button>
        </form>

        <a href="/"
          className="mt-4 flex items-center gap-1.5 font-baloo text-sm text-muted-foreground hover:text-foreground transition-colors no-underline">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Home
        </a>
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN DASHBOARD TAB
   ============================================================ */

function AdminDashboard() {
  const [stats, setStats] = useState<{ total: number; pending: number; paid: number; expired: number; cancel: number } | null>(null);
  const [dbStatus, setDbStatus] = useState<string>("checking");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/stats");
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setDbStatus(data.dbStatus);
      }
    } catch {
      setDbStatus("error");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const statCards = [
    { label: "Total Transaksi", value: stats?.total || 0, color: "#F97316", bg: "bg-[#F97316]/10", icon: <BarChart3 className="w-5 h-5" /> },
    { label: "Pending", value: stats?.pending || 0, color: "#EAB308", bg: "bg-[#EAB308]/10", icon: <Clock className="w-5 h-5" /> },
    { label: "Berhasil", value: stats?.paid || 0, color: "#4CAF50", bg: "bg-[#4CAF50]/10", icon: <CheckCircle2 className="w-5 h-5" /> },
    { label: "Expired", value: stats?.expired || 0, color: "#EF4444", bg: "bg-[#EF4444]/10", icon: <XCircle className="w-5 h-5" /> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <BarChart3 className="w-5 h-5 text-[#F97316]" />
        <h3 className="font-baloo text-lg font-bold text-foreground">Dashboard</h3>
      </div>

      {/* DB Status */}
      <div className={`neo-card p-3 flex items-center gap-2 ${dbStatus === "connected" ? "bg-[#4CAF50]/10 border-[#4CAF50]" : "bg-[#EF4444]/10 border-[#EF4444]"}`}
        style={{ borderColor: dbStatus === "connected" ? "#4CAF50" : "#EF4444" }}>
        <Database className={`w-4 h-4 ${dbStatus === "connected" ? "text-[#4CAF50]" : "text-[#EF4444]"}`} />
        <span className="font-poppins text-xs font-semibold">
          MongoDB: <span className={dbStatus === "connected" ? "text-[#4CAF50]" : "text-[#EF4444]"}>{dbStatus === "connected" ? "Connected" : "Disconnected"}</span>
        </span>
        <button onClick={fetchStats} className="ml-auto p-1 rounded-lg hover:bg-muted transition-colors">
          <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3">
        {statCards.map((card) => (
          <div key={card.label} className={`neo-card p-4 ${card.bg}`}>
            <div className="flex items-center gap-2 mb-2">
              <span style={{ color: card.color }}>{card.icon}</span>
              <span className="font-poppins text-[10px] font-semibold text-muted-foreground">{card.label}</span>
            </div>
            <p className="font-baloo text-3xl font-bold" style={{ color: card.color }}>{card.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN PAYMENT SETTINGS
   ============================================================ */

function AdminPaymentSettings({ settings, onUpdate }: { settings: Record<string, string>; onUpdate: (key: string, value: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <CreditCard className="w-5 h-5 text-[#F97316]" />
        <h3 className="font-baloo text-lg font-bold text-foreground">Payment Settings</h3>
      </div>

      <div className="neo-card bg-card p-4 space-y-4">
        <SettingInput label="Cashify License Key" value={settings.cashify_license || ""} onChange={(v) => onUpdate("cashify_license", v)} placeholder="cashify_xxxxx..." />
        <SettingInput label="Cashify QR ID" value={settings.cashify_qr_id || ""} onChange={(v) => onUpdate("cashify_qr_id", v)} placeholder="UUID format..." />
        <SettingInput label="QRIS Expiry (minutes)" value={settings.qris_expiry_minutes || ""} onChange={(v) => onUpdate("qris_expiry_minutes", v)} placeholder="5" type="number" />
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN TELEGRAM SETTINGS
   ============================================================ */

function AdminTelegramSettings({ settings, onUpdate }: { settings: Record<string, string>; onUpdate: (key: string, value: string) => void }) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/test-telegram", { method: "POST" });
      const data = await res.json();
      setTestResult({ success: data.success, message: data.message });
    } catch {
      setTestResult({ success: false, message: "Gagal terhubung ke server" });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Send className="w-5 h-5 text-[#0088cc]" />
        <h3 className="font-baloo text-lg font-bold text-foreground">Telegram Settings</h3>
      </div>

      <div className="neo-card bg-card p-4 space-y-4">
        <SettingInput label="Bot Token" value={settings.telegram_bot_token || ""} onChange={(v) => onUpdate("telegram_bot_token", v)} placeholder="123456:ABC-DEF..." />
        <SettingInput label="Admin Chat ID" value={settings.telegram_admin_id || ""} onChange={(v) => onUpdate("telegram_admin_id", v)} placeholder="8161333641" />
      </div>

      {/* Test Connection */}
      <div className="neo-card bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-baloo text-sm font-bold text-foreground">Test Connection</p>
            <p className="font-poppins text-[10px] text-muted-foreground">Kirim pesan test ke Telegram admin</p>
          </div>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={handleTest} disabled={testing}
            className="neo-btn-sm bg-[#0088cc] text-white px-4 py-2 font-baloo text-xs font-bold flex items-center gap-1.5 disabled:opacity-50">
            {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            {testing ? "Mengirim..." : "Test"}
          </motion.button>
        </div>
        {testResult && (
          <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
            className={`mt-3 p-2.5 rounded-xl border-2 text-xs font-poppins flex items-start gap-1.5 ${testResult.success ? "bg-[#4CAF50]/10 border-[#4CAF50] text-[#4CAF50]" : "bg-[#EF4444]/10 border-[#EF4444] text-[#EF4444]"}`}>
            {testResult.success ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
            {testResult.message}
          </motion.div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN WHATSAPP SETTINGS
   ============================================================ */

function AdminWhatsAppSettings({ settings, onUpdate }: { settings: Record<string, string>; onUpdate: (key: string, value: string) => void }) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/test-whatsapp", { method: "POST" });
      const data = await res.json();
      setTestResult({ success: data.success, message: data.message });
    } catch {
      setTestResult({ success: false, message: "Gagal terhubung ke server" });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <MessageCircle className="w-5 h-5 text-[#25D366]" />
        <h3 className="font-baloo text-lg font-bold text-foreground">WhatsApp / Fonnte</h3>
      </div>

      <div className="neo-card bg-card p-4 space-y-4">
        <SettingInput label="Fonnte API Key" value={settings.fonnte_api_key || ""} onChange={(v) => onUpdate("fonnte_api_key", v)} placeholder="Fonnte API key..." />
        <SettingInput label="Admin Number" value={settings.fonnte_admin_number || ""} onChange={(v) => onUpdate("fonnte_admin_number", v)} placeholder="62838xxxxxxxx" />
      </div>

      {/* Test Connection */}
      <div className="neo-card bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-baloo text-sm font-bold text-foreground">Test Connection</p>
            <p className="font-poppins text-[10px] text-muted-foreground">Kirim pesan test ke WhatsApp admin</p>
          </div>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={handleTest} disabled={testing}
            className="neo-btn-sm bg-[#25D366] text-white px-4 py-2 font-baloo text-xs font-bold flex items-center gap-1.5 disabled:opacity-50">
            {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            {testing ? "Mengirim..." : "Test"}
          </motion.button>
        </div>
        {testResult && (
          <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
            className={`mt-3 p-2.5 rounded-xl border-2 text-xs font-poppins flex items-start gap-1.5 ${testResult.success ? "bg-[#4CAF50]/10 border-[#4CAF50] text-[#4CAF50]" : "bg-[#EF4444]/10 border-[#EF4444] text-[#EF4444]"}`}>
            {testResult.success ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
            {testResult.message}
          </motion.div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN BRANDING SETTINGS
   ============================================================ */

function AdminBrandingSettings({ settings, onUpdate }: { settings: Record<string, string>; onUpdate: (key: string, value: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Palette className="w-5 h-5 text-[#A855F7]" />
        <h3 className="font-baloo text-lg font-bold text-foreground">Branding</h3>
      </div>

      <div className="neo-card bg-card p-4 space-y-4">
        <SettingInputWithUpload label="Logo URL" value={settings.logo_url || ""} onChange={(v) => onUpdate("logo_url", v)} placeholder="https://example.com/logo.png" accept="image/*" />
        {settings.logo_url && (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-muted">
            <img src={settings.logo_url} alt="Logo preview" className="w-10 h-10 rounded-lg border border-border object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            <span className="font-poppins text-[10px] text-muted-foreground">Preview</span>
          </div>
        )}
        <SettingInputWithUpload label="QRIS Logo URL" value={settings.qris_logo_url || ""} onChange={(v) => onUpdate("qris_logo_url", v)} placeholder="https://example.com/qris-logo.png" accept="image/*" />
        {settings.qris_logo_url && (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-muted">
            <img src={settings.qris_logo_url} alt="QRIS Logo preview" className="w-10 h-10 rounded-lg border border-border object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            <span className="font-poppins text-[10px] text-muted-foreground">Preview</span>
          </div>
        )}
        <SettingInput label="WhatsApp Number" value={settings.whatsapp_number || ""} onChange={(v) => onUpdate("whatsapp_number", v)} placeholder="62838xxxxxxxx" />
        <SettingInput label="WhatsApp Channel URL" value={settings.whatsapp_channel || ""} onChange={(v) => onUpdate("whatsapp_channel", v)} placeholder="https://whatsapp.com/channel/..." />
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN DATABASE TAB
   ============================================================ */

function AdminDatabaseTab() {
  const [dbInfo, setDbInfo] = useState<{ dbStatus: string; stats: { total: number; pending: number; paid: number; expired: number; cancel: number } } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDbInfo();
  }, []);

  const fetchDbInfo = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/stats");
      const data = await res.json();
      setDbInfo(data);
    } catch {
      setDbInfo(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Database className="w-5 h-5 text-[#4CAF50]" />
        <h3 className="font-baloo text-lg font-bold text-foreground">Database</h3>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
        </div>
      ) : (
        <>
          {/* Connection Status */}
          <div className={`neo-card p-4 ${dbInfo?.dbStatus === "connected" ? "bg-[#4CAF50]/10 border-[#4CAF50]" : "bg-[#EF4444]/10 border-[#EF4444]"}`}
            style={{ borderColor: dbInfo?.dbStatus === "connected" ? "#4CAF50" : "#EF4444" }}>
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${dbInfo?.dbStatus === "connected" ? "bg-[#4CAF50]" : "bg-[#EF4444]"}`}>
                {dbInfo?.dbStatus === "connected" ? <CheckCircle2 className="w-6 h-6 text-white" /> : <XCircle className="w-6 h-6 text-white" />}
              </div>
              <div>
                <p className="font-baloo text-base font-bold text-foreground">MongoDB Atlas</p>
                <p className={`font-poppins text-xs font-semibold ${dbInfo?.dbStatus === "connected" ? "text-[#4CAF50]" : "text-[#EF4444]"}`}>
                  {dbInfo?.dbStatus === "connected" ? "Terhubung" : "Terputus"}
                </p>
              </div>
              <button onClick={fetchDbInfo} className="ml-auto p-2 rounded-xl hover:bg-muted transition-colors">
                <RefreshCw className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* Collection Info */}
          <div className="neo-card bg-card p-4 space-y-3">
            <p className="font-baloo text-sm font-bold text-foreground">Koleksi: transactions</p>
            <div className="space-y-2">
              {[
                { label: "Total Dokumen", value: dbInfo?.stats.total || 0, color: "#F97316" },
                { label: "Pending", value: dbInfo?.stats.pending || 0, color: "#EAB308" },
                { label: "Berhasil (Paid/Success)", value: dbInfo?.stats.paid || 0, color: "#4CAF50" },
                { label: "Expired", value: dbInfo?.stats.expired || 0, color: "#EF4444" },
                { label: "Cancelled", value: dbInfo?.stats.cancel || 0, color: "#6B7280" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-muted">
                  <span className="font-poppins text-xs text-muted-foreground">{item.label}</span>
                  <span className="font-baloo text-sm font-bold" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Info Note */}
          <div className="neo-card bg-[#F97316]/5 p-3 flex items-start gap-2" style={{ borderColor: "#F97316" }}>
            <Info className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
            <p className="font-poppins text-[10px] text-muted-foreground">
              MongoDB Atlas menggunakan koneksi yang sama dengan aplikasi utama. Status koneksi merefleksikan koneksi server saat ini.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

/* ============================================================
   ADMIN APPEARANCE SETTINGS
   ============================================================ */

function AdminAppearanceSettings({ settings, onUpdate }: { settings: Record<string, string>; onUpdate: (key: string, value: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Palette className="w-5 h-5 text-[#EC4899]" />
        <h3 className="font-baloo text-lg font-bold text-foreground">Appearance</h3>
      </div>

      <div className="neo-card bg-card p-4 space-y-4">
        <SettingInput label="Slogan Text" value={settings.slogan || ""} onChange={(v) => onUpdate("slogan", v)} placeholder="Enter your slogan..." />

        {/* Slogan Enabled Toggle */}
        <div className="space-y-1.5">
          <label className="font-baloo text-xs font-bold text-foreground">Show Slogan</label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onUpdate("slogan_enabled", settings.slogan_enabled === "true" ? "false" : "true")}
              className={`relative w-12 h-6 rounded-full transition-colors border-2 border-border ${settings.slogan_enabled === "true" ? "bg-[#4CAF50]" : "bg-muted"}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white border border-border transition-transform ${settings.slogan_enabled === "true" ? "translate-x-6" : "translate-x-0"}`} />
            </button>
            <span className="font-poppins text-xs text-muted-foreground">{settings.slogan_enabled === "true" ? "Enabled" : "Disabled"}</span>
          </div>
        </div>

        <SettingInputWithUpload label="Custom Logo URL" value={settings.custom_logo_upload || ""} onChange={(v) => onUpdate("custom_logo_upload", v)} placeholder="https://example.com/logo.png" accept="image/*" />
        {settings.custom_logo_upload && (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-muted">
            <img src={settings.custom_logo_upload} alt="Custom Logo preview" className="w-10 h-10 rounded-lg border border-border object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            <span className="font-poppins text-[10px] text-muted-foreground">Logo Preview</span>
          </div>
        )}
      </div>

      {/* Banner Carousel Settings */}
      <div className="neo-card bg-card p-4 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <ImageIcon className="w-4 h-4 text-[#EC4899]" />
          <h4 className="font-baloo text-sm font-bold text-foreground">Banner Carousel</h4>
        </div>

        {/* Banner Enabled Toggle */}
        <div className="space-y-1.5">
          <label className="font-baloo text-xs font-bold text-foreground">Enable Banner Carousel</label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onUpdate("banner_enabled", settings.banner_enabled === "true" ? "false" : "true")}
              className={`relative w-12 h-6 rounded-full transition-colors border-2 border-border ${settings.banner_enabled === "true" ? "bg-[#4CAF50]" : "bg-muted"}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white border border-border transition-transform ${settings.banner_enabled === "true" ? "translate-x-6" : "translate-x-0"}`} />
            </button>
            <span className="font-poppins text-xs text-muted-foreground">{settings.banner_enabled === "true" ? "Enabled" : "Disabled"}</span>
          </div>
        </div>

        <SettingInputWithUpload label="Banner 1 URL" value={settings.banner_1_url || ""} onChange={(v) => onUpdate("banner_1_url", v)} placeholder="https://example.com/banner1.png" accept="image/*" />
        {settings.banner_1_url && (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-muted">
            <img src={settings.banner_1_url} alt="Banner 1 preview" className="h-12 rounded-lg border border-border object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            <span className="font-poppins text-[10px] text-muted-foreground">Banner 1 Preview</span>
          </div>
        )}

        <SettingInputWithUpload label="Banner 2 URL" value={settings.banner_2_url || ""} onChange={(v) => onUpdate("banner_2_url", v)} placeholder="https://example.com/banner2.png" accept="image/*" />
        {settings.banner_2_url && (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-muted">
            <img src={settings.banner_2_url} alt="Banner 2 preview" className="h-12 rounded-lg border border-border object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            <span className="font-poppins text-[10px] text-muted-foreground">Banner 2 Preview</span>
          </div>
        )}

        <SettingInputWithUpload label="Banner 3 URL" value={settings.banner_3_url || ""} onChange={(v) => onUpdate("banner_3_url", v)} placeholder="https://example.com/banner3.png" accept="image/*" />
        {settings.banner_3_url && (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-muted">
            <img src={settings.banner_3_url} alt="Banner 3 preview" className="h-12 rounded-lg border border-border object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            <span className="font-poppins text-[10px] text-muted-foreground">Banner 3 Preview</span>
          </div>
        )}

        <SettingInput label="Banner Slide Interval (seconds)" value={settings.banner_interval || ""} onChange={(v) => onUpdate("banner_interval", v)} placeholder="4" type="number" />

        {/* Banner Info Note */}
        <div className="neo-card bg-[#EC4899]/5 p-3 flex items-start gap-2" style={{ borderColor: "#EC4899" }}>
          <Info className="w-4 h-4 text-[#EC4899] shrink-0 mt-0.5" />
          <p className="font-poppins text-[10px] text-muted-foreground">
            Upload banner images (recommended 3:1 aspect ratio, e.g., 1200x400). When enabled, the carousel will replace the default banner. If only one banner is set, it shows as a static image.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN MUSIC SETTINGS
   ============================================================ */

function AdminMusicSettings({ settings, onUpdate }: { settings: Record<string, string>; onUpdate: (key: string, value: string) => void }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);

  const handlePreview = () => {
    if (!settings.music_url) return;
    if (previewPlaying && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setPreviewPlaying(false);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(settings.music_url);
      audio.volume = 0.5;
      audio.onended = () => setPreviewPlaying(false);
      audio.onerror = () => setPreviewPlaying(false);
      audio.play().catch(() => setPreviewPlaying(false));
      audioRef.current = audio;
      setPreviewPlaying(true);
    }
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Music className="w-5 h-5 text-[#06B6D4]" />
        <h3 className="font-baloo text-lg font-bold text-foreground">Music</h3>
      </div>

      <div className="neo-card bg-card p-4 space-y-4">
        <SettingInputWithUpload label="Music URL" value={settings.music_url || ""} onChange={(v) => onUpdate("music_url", v)} placeholder="https://example.com/music.mp3" accept="audio/*" />

        {/* Music Enabled Toggle */}
        <div className="space-y-1.5">
          <label className="font-baloo text-xs font-bold text-foreground">Enable Music</label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onUpdate("music_enabled", settings.music_enabled === "true" ? "false" : "true")}
              className={`relative w-12 h-6 rounded-full transition-colors border-2 border-border ${settings.music_enabled === "true" ? "bg-[#4CAF50]" : "bg-muted"}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white border border-border transition-transform ${settings.music_enabled === "true" ? "translate-x-6" : "translate-x-0"}`} />
            </button>
            <span className="font-poppins text-xs text-muted-foreground">{settings.music_enabled === "true" ? "Enabled" : "Disabled"}</span>
          </div>
        </div>

        {/* Music Autoplay Toggle */}
        <div className="space-y-1.5">
          <label className="font-baloo text-xs font-bold text-foreground">Autoplay Music</label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onUpdate("music_autoplay", settings.music_autoplay === "true" ? "false" : "true")}
              className={`relative w-12 h-6 rounded-full transition-colors border-2 border-border ${settings.music_autoplay === "true" ? "bg-[#4CAF50]" : "bg-muted"}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white border border-border transition-transform ${settings.music_autoplay === "true" ? "translate-x-6" : "translate-x-0"}`} />
            </button>
            <span className="font-poppins text-xs text-muted-foreground">{settings.music_autoplay === "true" ? "Enabled" : "Disabled"}</span>
          </div>
        </div>

        {/* Music Loop Info */}
        <div className="neo-card bg-[#06B6D4]/5 p-3 flex items-start gap-2" style={{ borderColor: "#06B6D4" }}>
          <Info className="w-4 h-4 text-[#06B6D4] shrink-0 mt-0.5" />
          <p className="font-poppins text-[10px] text-muted-foreground">
            Music akan diputar sekali saat halaman dimuat (jika autoplay aktif). Tidak ada loop/repeat.
          </p>
        </div>
      </div>

      {/* Audio Preview */}
      {settings.music_url && (
        <div className="neo-card bg-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0 mr-3">
              <p className="font-baloo text-sm font-bold text-foreground">Preview</p>
              <p className="font-poppins text-[10px] text-muted-foreground truncate">{settings.music_url}</p>
            </div>
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={handlePreview}
              className={`neo-btn-sm px-4 py-2 font-baloo text-xs font-bold flex items-center gap-1.5 ${previewPlaying ? "bg-[#EF4444] text-white" : "bg-[#06B6D4] text-white"}`}
            >
              {previewPlaying ? <><Pause className="w-3.5 h-3.5" /> Stop</> : <><Play className="w-3.5 h-3.5" /> Play</>}
            </motion.button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ADMIN SECURITY SETTINGS
   ============================================================ */

function AdminSecuritySettings({ settings, onUpdate }: { settings: Record<string, string>; onUpdate: (key: string, value: string) => void }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Shield className="w-5 h-5 text-[#EF4444]" />
        <h3 className="font-baloo text-lg font-bold text-foreground">Security</h3>
      </div>

      <div className="neo-card bg-card p-4 space-y-4">
        <div className="space-y-1.5">
          <label className="font-baloo text-xs font-bold text-foreground">Admin Password</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={settings.admin_password || ""}
              onChange={(e) => onUpdate("admin_password", e.target.value)}
              placeholder="Enter new admin password..."
              className="w-full px-3 py-2.5 rounded-xl border-2 border-border bg-muted font-poppins text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#F97316] transition-colors pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {showPassword ? <VolumeX className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Info Note */}
        <div className="neo-card bg-[#F97316]/5 p-3 flex items-start gap-2" style={{ borderColor: "#F97316" }}>
          <Info className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
          <p className="font-poppins text-[10px] text-muted-foreground">
            Mengubah password akan mengubah password yang digunakan untuk login ke admin panel. Pastikan Anda mengingat password baru!
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ADMIN PANEL — MAIN VIEW
   ============================================================ */

function AdminPanel() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<"dashboard" | "payment" | "telegram" | "whatsapp" | "branding" | "appearance" | "music" | "security" | "database">("dashboard");
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [settingsSource, setSettingsSource] = useState<Record<string, string>>({});
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ success: boolean; message: string } | null>(null);
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Fetch settings when unlocked
  useEffect(() => {
    if (isUnlocked) {
      fetchSettings();
    }
  }, [isUnlocked]);

  const fetchSettings = async () => {
    setLoadingSettings(true);
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (data.success) {
        const values: Record<string, string> = {};
        const sources: Record<string, string> = {};
        for (const [key, val] of Object.entries(data.settings as Record<string, { value: string; source: string }>)) {
          values[key] = val.value;
          sources[key] = val.source;
        }
        setSettings(values);
        setSettingsSource(sources);
        setDirtyKeys(new Set());
      }
    } catch {
      console.error("Failed to fetch settings");
    } finally {
      setLoadingSettings(false);
    }
  };

  const handleSettingUpdate = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setDirtyKeys((prev) => new Set(prev).add(key));
  };

  const handleSave = async () => {
    if (dirtyKeys.size === 0) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const updates: Record<string, string> = {};
      dirtyKeys.forEach((key) => {
        updates[key] = settings[key] || "";
      });
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: updates }),
      });
      const data = await res.json();
      setSaveMessage({ success: data.success, message: data.message });
      if (data.success) {
        setDirtyKeys(new Set());
        setTimeout(() => setSaveMessage(null), 3000);
      }
    } catch {
      setSaveMessage({ success: false, message: "Gagal menyimpan pengaturan" });
    } finally {
      setSaving(false);
    }
  };

  if (!isUnlocked) {
    return <AdminLockScreen onUnlock={() => setIsUnlocked(true)} />;
  }

  const tabs = [
    { id: "dashboard" as const, label: "Dashboard", icon: <BarChart3 className="w-4 h-4" />, color: "#F97316" },
    { id: "payment" as const, label: "Payment", icon: <CreditCard className="w-4 h-4" />, color: "#F97316" },
    { id: "telegram" as const, label: "Telegram", icon: <Send className="w-4 h-4" />, color: "#0088cc" },
    { id: "whatsapp" as const, label: "WhatsApp", icon: <MessageCircle className="w-4 h-4" />, color: "#25D366" },
    { id: "branding" as const, label: "Branding", icon: <Palette className="w-4 h-4" />, color: "#A855F7" },
    { id: "appearance" as const, label: "Appearance", icon: <Palette className="w-4 h-4" />, color: "#EC4899" },
    { id: "music" as const, label: "Music", icon: <Music className="w-4 h-4" />, color: "#06B6D4" },
    { id: "security" as const, label: "Security", icon: <Shield className="w-4 h-4" />, color: "#EF4444" },
    { id: "database" as const, label: "Database", icon: <Database className="w-4 h-4" />, color: "#4CAF50" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <section className="max-w-4xl mx-auto px-4 py-4">
        {/* Admin Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            {/* Hamburger menu - mobile only */}
            <button onClick={() => setSidebarOpen(true)}
              className="md:hidden w-9 h-9 rounded-lg border-2 border-border bg-card flex items-center justify-center shadow-[2px_2px_0px_var(--neo-shadow)] hover:bg-primary/20 transition-colors">
              <Menu className="w-4 h-4 text-foreground" />
            </button>
            <a href="/"
              className="w-9 h-9 rounded-lg border-2 border-border bg-card flex items-center justify-center shadow-[2px_2px_0px_var(--neo-shadow)] hover:bg-primary/20 transition-colors no-underline">
              <ArrowLeft className="w-4 h-4 text-foreground" />
            </a>
            <div>
              <h2 className="font-baloo text-xl font-bold text-foreground">Admin Panel</h2>
              <p className="text-[10px] font-poppins text-muted-foreground">Kelola pengaturan UpinPay</p>
            </div>
          </div>
          <button onClick={() => { setIsUnlocked(false); }}
            className="neo-card-sm bg-[#EF4444]/10 px-3 py-1.5 flex items-center gap-1.5 text-[#EF4444] hover:bg-[#EF4444]/20 transition-colors">
            <LogOut className="w-3.5 h-3.5" />
            <span className="font-baloo text-xs font-bold">Logout</span>
          </button>
        </div>

        {/* Layout: Sidebar + Content */}
        <div className="flex gap-4">
          {/* Sidebar - Desktop (always visible on md+) */}
          <aside className="hidden md:flex flex-col w-52 shrink-0">
            <nav className="neo-card bg-card p-2 space-y-1" style={{ background: "var(--neo-bg)" }}>
              {tabs.map((tab) => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-baloo text-xs font-bold transition-all ${
                    activeTab === tab.id
                      ? "text-white shadow-[2px_2px_0px_var(--neo-shadow)]"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                  style={activeTab === tab.id ? { backgroundColor: tab.color } : undefined}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </nav>
          </aside>

          {/* Mobile Sidebar Overlay */}
          <AnimatePresence>
            {sidebarOpen && (
              <>
                <div className="fixed inset-0 z-40 bg-black/30 md:hidden" onClick={() => setSidebarOpen(false)} />
                <motion.aside
                  initial={{ x: -280 }}
                  animate={{ x: 0 }}
                  exit={{ x: -280 }}
                  transition={{ duration: 0.2 }}
                  className="fixed left-0 top-0 bottom-0 w-64 z-50 md:hidden"
                >
                  <nav className="neo-card bg-card p-3 h-full space-y-1 rounded-r-2xl border-l-0" style={{ background: "var(--neo-bg)" }}>
                    <div className="flex items-center justify-between mb-3 pb-2 border-b-2 border-border">
                      <span className="font-baloo text-sm font-bold text-foreground">Navigation</span>
                      <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                        <X className="w-4 h-4 text-foreground" />
                      </button>
                    </div>
                    {tabs.map((tab) => (
                      <button key={tab.id} onClick={() => { setActiveTab(tab.id); setSidebarOpen(false); }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-baloo text-xs font-bold transition-all ${
                          activeTab === tab.id
                            ? "text-white shadow-[2px_2px_0px_var(--neo-shadow)]"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                        style={activeTab === tab.id ? { backgroundColor: tab.color } : undefined}
                      >
                        {tab.icon}
                        {tab.label}
                      </button>
                    ))}
                  </nav>
                </motion.aside>
              </>
            )}
          </AnimatePresence>

          {/* Content Area */}
          <div className="flex-1 min-w-0">
            {/* Tab Content */}
            {loadingSettings && activeTab !== "dashboard" && activeTab !== "database" ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
            ) : (
              <>
                {activeTab === "dashboard" && <AdminDashboard />}
                {activeTab === "payment" && <AdminPaymentSettings settings={settings} onUpdate={handleSettingUpdate} />}
                {activeTab === "telegram" && <AdminTelegramSettings settings={settings} onUpdate={handleSettingUpdate} />}
                {activeTab === "whatsapp" && <AdminWhatsAppSettings settings={settings} onUpdate={handleSettingUpdate} />}
                {activeTab === "branding" && <AdminBrandingSettings settings={settings} onUpdate={handleSettingUpdate} />}
                {activeTab === "appearance" && <AdminAppearanceSettings settings={settings} onUpdate={handleSettingUpdate} />}
                {activeTab === "music" && <AdminMusicSettings settings={settings} onUpdate={handleSettingUpdate} />}
                {activeTab === "security" && <AdminSecuritySettings settings={settings} onUpdate={handleSettingUpdate} />}
                {activeTab === "database" && <AdminDatabaseTab />}
              </>
            )}
          </div>
        </div>

        {/* Save Button (visible when there are unsaved changes) */}
        {activeTab !== "dashboard" && activeTab !== "database" && dirtyKeys.size > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-20 left-0 right-0 px-4 z-30">
            <div className="max-w-4xl mx-auto">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={handleSave} disabled={saving}
                className="w-full neo-btn bg-gradient-to-r from-[#4CAF50] to-green-500 text-white py-3.5 font-baloo text-base font-bold flex items-center justify-center gap-2 shadow-[4px_4px_0px_var(--neo-shadow)]">
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                {saving ? "Menyimpan..." : `Simpan Perubahan (${dirtyKeys.size})`}
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Save Message */}
        {saveMessage && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className={`fixed bottom-32 left-0 right-0 px-4 z-30`}>
            <div className="max-w-4xl mx-auto">
              <div className={`neo-card p-3 flex items-center gap-2 ${saveMessage.success ? "bg-[#4CAF50]/10 border-[#4CAF50]" : "bg-[#EF4444]/10 border-[#EF4444]"}`}
                style={{ borderColor: saveMessage.success ? "#4CAF50" : "#EF4444" }}>
                {saveMessage.success ? <CheckCircle2 className="w-4 h-4 text-[#4CAF50]" /> : <AlertCircle className="w-4 h-4 text-[#EF4444]" />}
                <span className={`font-poppins text-xs font-semibold ${saveMessage.success ? "text-[#4CAF50]" : "text-[#EF4444]"}`}>{saveMessage.message}</span>
              </div>
            </div>
          </motion.div>
        )}
      </section>
    </div>
  );
}

/* ============================================================
   ADMIN PAGE — EXPORT
   ============================================================ */

export default function AdminPage() {
  return <AdminPanel />;
}
