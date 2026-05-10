"use client";

import React, { useState, useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeCanvas } from "qrcode.react";
import { useTheme } from "next-themes";
import { useUpinPayStore, COUNTRY_CONFIG, EXCHANGE_RATE_IDR_TO_MYR } from "@/lib/store";
import type { CountryCode } from "@/lib/store";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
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
  Music,
  Volume2,
  VolumeX,
  Play,
  Pause,
} from "lucide-react";

/* ============================================================
   CONSTANTS
   ============================================================ */

const QUICK_AMOUNTS_IDR = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 250000];
const QUICK_AMOUNTS_MYR = [1, 3, 5, 10, 20, 50, 100, 200];

// QRIS expiry in minutes (default, will be overridden by public settings)
const QRIS_EXPIRY_MINUTES_DEFAULT = parseInt(process.env.NEXT_PUBLIC_QRIS_EXPIRY_MINUTES || "5", 10);

// WhatsApp channel from env
const WHATSAPP_CHANNEL = process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL || "";
const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6283856801224";

// Logo URL from env (fallback to /upinpay-logo.png)
const LOGO_URL = process.env.NEXT_PUBLIC_LOGO_URL || "/upinpay-logo.png";

// QRIS Logo URL from env (fallback to /qris-logo.png)
const QRIS_LOGO_URL = process.env.NEXT_PUBLIC_QRIS_LOGO_URL || "/qris-logo.png";

function formatCurrency(amount: number, country: CountryCode = "ID"): string {
  const config = COUNTRY_CONFIG[country];
  if (country === "MY") {
    return new Intl.NumberFormat("ms-MY", {
      style: "currency",
      currency: "MYR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Convert IDR amount to MYR
function convertToMYR(idrAmount: number): number {
  return Math.round((idrAmount / EXCHANGE_RATE_IDR_TO_MYR) * 100) / 100;
}

/* ============================================================
   CONFETTI COMPONENT
   ============================================================ */

function Confetti() {
  const colors = ["#FFD93D", "#4CAF50", "#3B82F6", "#FF6B6B", "#A855F7", "#F97316", "#06B6D4"];
  const shapes = ["circle", "square", "triangle"];
  const pieces = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    color: colors[Math.floor(Math.random() * colors.length)],
    delay: `${Math.random() * 2}s`,
    duration: `${2 + Math.random() * 3}s`,
    size: 6 + Math.random() * 10,
    shape: shapes[Math.floor(Math.random() * shapes.length)],
  }));

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((piece) => (
        <div
          key={piece.id}
          className="confetti-piece"
          style={{
            left: piece.left,
            width: `${piece.size}px`,
            height: `${piece.size}px`,
            backgroundColor: piece.color,
            animationDelay: piece.delay,
            animationDuration: piece.duration,
            borderRadius: piece.shape === "circle" ? "50%" : piece.shape === "triangle" ? "0" : "2px",
            clipPath: piece.shape === "triangle" ? "polygon(50% 0%, 0% 100%, 100% 100%)" : undefined,
          }}
        />
      ))}
    </div>
  );
}

/* ============================================================
   COUNTDOWN TIMER COMPONENT — 5 MINUTE DEFAULT
   ============================================================ */

function CountdownTimer({ expiredAt, onExpired, expiryMinutes }: { expiredAt: string; onExpired?: () => void; expiryMinutes?: number }) {
  const [timeLeft, setTimeLeft] = useState({ minutes: 0, seconds: 0, total: 0 });
  const [isExpired, setIsExpired] = useState(false);
  const expiredCalledRef = useRef(false);

  const effectiveExpiryMinutes = expiryMinutes || QRIS_EXPIRY_MINUTES_DEFAULT;

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date().getTime();
      const expired = new Date(expiredAt).getTime();
      const diff = expired - now;
      if (diff <= 0) {
        setIsExpired(true);
        setTimeLeft({ minutes: 0, seconds: 0, total: 0 });
        if (!expiredCalledRef.current && onExpired) {
          expiredCalledRef.current = true;
          onExpired();
        }
        return;
      }
      setTimeLeft({ minutes: Math.floor(diff / (1000 * 60)), seconds: Math.floor((diff % (1000 * 60)) / 1000), total: diff });
    };
    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [expiredAt, onExpired]);

  const progressPercent = isExpired ? 0 : Math.min(100, (timeLeft.total / (effectiveExpiryMinutes * 60 * 1000)) * 100);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-1.5">
        <Timer className="w-4 h-4 text-foreground" />
        <span className="font-baloo text-sm font-bold text-foreground">{isExpired ? "Waktu Habis!" : "Sisa Waktu:"}</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="neo-card-sm bg-card px-3 py-1.5 flex items-center gap-1">
          <span className="font-baloo text-2xl font-bold text-foreground">{String(timeLeft.minutes).padStart(2, "0")}</span>
          <span className="text-xs text-muted-foreground">menit</span>
        </div>
        <span className="font-baloo text-2xl font-bold text-foreground animate-pulse">:</span>
        <div className="neo-card-sm bg-card px-3 py-1.5 flex items-center gap-1">
          <span className="font-baloo text-2xl font-bold text-foreground">{String(timeLeft.seconds).padStart(2, "0")}</span>
          <span className="text-xs text-muted-foreground">detik</span>
        </div>
      </div>
      <div className="w-full h-2 bg-muted rounded-full border border-border overflow-hidden mt-1">
        <motion.div className="h-full rounded-full"
          style={{ backgroundColor: isExpired ? "#EF4444" : timeLeft.total < 60000 ? "#F97316" : "#4CAF50" }}
          initial={{ width: "100%" }} animate={{ width: `${progressPercent}%` }} transition={{ duration: 1, ease: "linear" }}
        />
      </div>
    </div>
  );
}

/* ============================================================
   STATUS BADGE COMPONENT
   ============================================================ */

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
    pending: { label: "PENDING", className: "badge-pending", icon: <Clock className="w-3.5 h-3.5" /> },
    paid: { label: "BERHASIL", className: "badge-success", icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
    success: { label: "BERHASIL", className: "badge-success", icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
    expired: { label: "EXPIRED", className: "badge-expired", icon: <XCircle className="w-3.5 h-3.5" /> },
    cancel: { label: "DIBATALKAN", className: "badge-expired", icon: <XCircle className="w-3.5 h-3.5" /> },
  };
  const c = config[status] || config.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${c.className}`}>
      {c.icon} {c.label}
    </span>
  );
}

/* ============================================================
   COPY BUTTON COMPONENT
   ============================================================ */

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(text); } catch {
      const textarea = document.createElement("textarea"); textarea.value = text;
      document.body.appendChild(textarea); textarea.select(); document.execCommand("copy"); document.body.removeChild(textarea);
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={handleCopy} className="neo-card-sm flex items-center gap-1 px-2.5 py-1 bg-primary hover:bg-primary/80 text-primary-foreground text-xs font-bold transition-colors">
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {copied ? "Tersalin!" : "Salin"}
    </button>
  );
}

/* ============================================================
   SKELETON LOADING
   ============================================================ */

function SkeletonCard() {
  return (
    <div className="neo-card bg-card p-6 space-y-4">
      <div className="qr-shimmer h-6 w-3/4 rounded-lg" />
      <div className="qr-shimmer h-4 w-1/2 rounded-lg" />
      <div className="qr-shimmer h-48 w-48 mx-auto rounded-xl" />
      <div className="qr-shimmer h-10 w-full rounded-lg" />
    </div>
  );
}

/* ============================================================
   COUNTRY SELECTOR COMPONENT
   ============================================================ */

function CountrySelector() {
  const { country, setCountry, setAmount } = useUpinPayStore();

  const handleCountryChange = (newCountry: CountryCode) => {
    setCountry(newCountry);
    if (newCountry === "MY") {
      setAmount(10);
    } else {
      setAmount(10000);
    }
  };

  return (
    <div className="neo-card p-4" style={{ background: "var(--neo-bg)" }}>
      <div className="flex items-center gap-2 mb-3">
        <Globe className="w-4 h-4 text-[#F97316]" />
        <span className="font-baloo text-sm font-bold text-foreground">Pilih Negara</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(Object.keys(COUNTRY_CONFIG) as CountryCode[]).map((code) => {
          const cfg = COUNTRY_CONFIG[code];
          const isSelected = country === code;
          return (
            <button key={code} onClick={() => handleCountryChange(code)}
              className={`px-3 py-3 text-center transition-all border-2 rounded-xl ${
                isSelected
                  ? "bg-[#4CAF50] text-white border-[#4CAF50] shadow-[3px_3px_0px_var(--neo-shadow)]"
                  : "border-border shadow-[2px_2px_0px_var(--neo-shadow)] hover:shadow-[3px_3px_0px_var(--neo-shadow)] hover:translate-x-[-0.5px] hover:translate-y-[-0.5px]"
              }`}
              style={!isSelected ? { background: "var(--muted)" } : undefined}
            >
              <span className="text-2xl block mb-1">{cfg.flag}</span>
              <span
                className={`font-baloo text-sm font-extrabold block ${isSelected ? "text-white" : ""}`}
                style={!isSelected ? { color: "var(--foreground)", textShadow: "0.5px 0.5px 0px rgba(0,0,0,0.1)" } : undefined}
              >
                {cfg.label}
              </span>
              <span className={`text-[10px] font-poppins font-semibold block mt-0.5 ${isSelected ? "text-white/90" : ""}`}
                style={!isSelected ? { color: "var(--muted-foreground)" } : undefined}
              >
                {cfg.currency} • {code}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   HEADER — WITH THEME TOGGLE & 3-DOT MENU
   ============================================================ */

function Header() {
  const { view, setView } = useUpinPayStore();
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  return (
    <header className="sticky top-0 z-40 glass border-b-[3px] border-border">
      <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-12 h-12 rounded-xl border-2 border-border bg-primary flex items-center justify-center overflow-hidden shadow-[2px_2px_0px_var(--neo-shadow)]">
            <img src={LOGO_URL} alt="UpinPay" className="w-full h-full object-cover"
              onError={(e) => { const t = e.target as HTMLImageElement; t.style.display="none"; if(t.parentElement) t.parentElement.innerHTML='<span class="font-baloo text-lg font-bold text-primary-foreground">U</span>'; }}
            />
          </div>
          <div>
            <h1 className="font-baloo text-xl font-bold text-foreground leading-tight">UpinPay</h1>
            <p className="text-[10px] font-poppins text-muted-foreground leading-tight">QRIS Payment Gateway</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 neo-card-sm bg-[#4CAF50]/10 px-2.5 py-1.5">
            <Shield className="w-3.5 h-3.5 text-[#4CAF50]" />
            <span className="text-[10px] font-bold text-[#4CAF50]">Aman</span>
          </div>
          {/* Theme Toggle — 4-way: light → dark → rain → halloween → light */}
          {mounted && (
            <button
              onClick={() => {
                if (theme === "light") setTheme("dark");
                else if (theme === "dark") setTheme("rain");
                else if (theme === "rain") setTheme("halloween");
                else setTheme("light");
              }}
              className="w-9 h-9 rounded-lg border-2 border-border bg-card flex items-center justify-center shadow-[2px_2px_0px_var(--neo-shadow)] hover:bg-primary/20 transition-colors"
              aria-label={
                theme === "light" ? "Switch to dark mode" :
                theme === "dark" ? "Switch to rain mode" :
                theme === "rain" ? "Switch to halloween mode" :
                "Switch to light mode"
              }
            >
              {theme === "dark" ? (
                <CloudRain className="w-4 h-4 text-primary" />
              ) : theme === "rain" ? (
                <Skull className="w-4 h-4 text-primary" />
              ) : theme === "halloween" ? (
                <Sun className="w-4 h-4 text-primary" />
              ) : (
                <Moon className="w-4 h-4 text-foreground" />
              )}
            </button>
          )}
          {/* 3-dot menu button */}
          <div className="relative">
            <button onClick={() => setMenuOpen(!menuOpen)}
              className="w-9 h-9 rounded-lg border-2 border-border bg-card flex items-center justify-center shadow-[2px_2px_0px_var(--neo-shadow)] hover:bg-primary/20 transition-colors"
              aria-label="Menu" aria-expanded={menuOpen}
            >
              <MoreVertical className="w-4 h-4 text-foreground" />
            </button>
            {/* Dropdown menu */}
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 w-52 neo-card bg-card p-1.5 z-50"
                  onClick={() => setMenuOpen(false)}
                >
                  <button onClick={() => setView("form")}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${view === "form" ? "bg-primary/30 text-foreground" : "text-foreground hover:bg-muted"}`}
                  >
                    <Home className="w-4 h-4" />
                    <span className="font-baloo">Home</span>
                  </button>
                  <button onClick={() => setView("check")}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${view === "check" ? "bg-primary/30 text-foreground" : "text-foreground hover:bg-muted"}`}
                  >
                    <Search className="w-4 h-4" />
                    <span className="font-baloo">Cek Transaksi</span>
                  </button>

                  {/* Divider */}
                  <div className="my-1.5 border-t border-border/30" />

                  {/* WhatsApp Channel */}
                  {WHATSAPP_CHANNEL && (
                    <a href={WHATSAPP_CHANNEL} target="_blank" rel="noopener noreferrer"
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors text-foreground hover:bg-green-500/10 no-underline"
                    >
                      <MessageCircle className="w-4 h-4 text-green-500" />
                      <span className="font-baloo">Join Saluran WhatsApp</span>
                      <ExternalLink className="w-3 h-3 text-muted-foreground ml-auto" />
                    </a>
                  )}

                  {/* WhatsApp Admin */}
                  <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer"
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors text-foreground hover:bg-green-500/10 no-underline"
                  >
                    <Phone className="w-4 h-4 text-green-500" />
                    <span className="font-baloo">WhatsApp Admin</span>
                    <ExternalLink className="w-3 h-3 text-muted-foreground ml-auto" />
                  </a>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      {/* Click outside to close menu */}
      {menuOpen && <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />}
    </header>
  );
}

/* ============================================================
   SUN COMPONENT (Light Mode)
   ============================================================ */

function SunAnimation() {
  return (
    <div className="sun-container">
      <div className="sun-core">
        <div className="sun-face">
          <div className="sun-eye sun-eye-left" />
          <div className="sun-eye sun-eye-right" />
          <div className="sun-smile" />
        </div>
        <div className="sun-rays">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="sun-ray"
              style={{ "--ray-angle": `${i * 45}deg` } as React.CSSProperties}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   NIGHT SKY COMPONENT (Dark Mode)
   ============================================================ */

// Deterministic star positions to avoid hydration mismatch
const NIGHT_STARS = [
  { id: 0, left: "12%", top: "8%", size: "md", delay: "0.5s", duration: "3s" },
  { id: 1, left: "28%", top: "15%", size: "sm", delay: "1.2s", duration: "2.5s" },
  { id: 2, left: "45%", top: "5%", size: "lg", delay: "0.3s", duration: "4s" },
  { id: 3, left: "62%", top: "22%", size: "md", delay: "2.1s", duration: "3.2s" },
  { id: 4, left: "78%", top: "10%", size: "sm", delay: "1.8s", duration: "2.8s" },
  { id: 5, left: "90%", top: "18%", size: "md", delay: "0.7s", duration: "3.5s" },
  { id: 6, left: "5%", top: "30%", size: "sm", delay: "2.5s", duration: "2.2s" },
  { id: 7, left: "18%", top: "42%", size: "lg", delay: "1.0s", duration: "4.2s" },
  { id: 8, left: "35%", top: "35%", size: "md", delay: "3.2s", duration: "3.0s" },
  { id: 9, left: "52%", top: "48%", size: "sm", delay: "0.9s", duration: "2.6s" },
  { id: 10, left: "68%", top: "38%", size: "md", delay: "1.5s", duration: "3.8s" },
  { id: 11, left: "82%", top: "45%", size: "lg", delay: "2.8s", duration: "4.5s" },
  { id: 12, left: "95%", top: "32%", size: "sm", delay: "0.4s", duration: "2.4s" },
  { id: 13, left: "8%", top: "55%", size: "md", delay: "1.9s", duration: "3.3s" },
  { id: 14, left: "22%", top: "58%", size: "sm", delay: "3.5s", duration: "2.9s" },
  { id: 15, left: "40%", top: "52%", size: "md", delay: "0.6s", duration: "3.6s" },
  { id: 16, left: "55%", top: "60%", size: "lg", delay: "2.2s", duration: "4.1s" },
  { id: 17, left: "72%", top: "55%", size: "sm", delay: "1.3s", duration: "2.7s" },
  { id: 18, left: "88%", top: "50%", size: "md", delay: "3.0s", duration: "3.4s" },
  { id: 19, left: "15%", top: "3%", size: "sm", delay: "0.8s", duration: "2.3s" },
  { id: 20, left: "33%", top: "20%", size: "md", delay: "2.4s", duration: "3.1s" },
  { id: 21, left: "48%", top: "28%", size: "sm", delay: "1.6s", duration: "2.5s" },
  { id: 22, left: "65%", top: "12%", size: "lg", delay: "0.2s", duration: "4.3s" },
  { id: 23, left: "80%", top: "25%", size: "md", delay: "3.3s", duration: "3.7s" },
  { id: 24, left: "93%", top: "8%", size: "sm", delay: "1.1s", duration: "2.1s" },
  { id: 25, left: "3%", top: "45%", size: "md", delay: "2.7s", duration: "3.9s" },
  { id: 26, left: "25%", top: "50%", size: "sm", delay: "0.5s", duration: "2.8s" },
  { id: 27, left: "42%", top: "40%", size: "lg", delay: "1.4s", duration: "4.4s" },
  { id: 28, left: "58%", top: "15%", size: "md", delay: "3.1s", duration: "3.0s" },
  { id: 29, left: "75%", top: "42%", size: "sm", delay: "0.9s", duration: "2.6s" },
  { id: 30, left: "10%", top: "20%", size: "md", delay: "2.0s", duration: "3.5s" },
  { id: 31, left: "30%", top: "45%", size: "sm", delay: "1.7s", duration: "2.4s" },
  { id: 32, left: "50%", top: "10%", size: "lg", delay: "0.1s", duration: "4.0s" },
  { id: 33, left: "70%", top: "5%", size: "md", delay: "2.9s", duration: "3.2s" },
  { id: 34, left: "85%", top: "15%", size: "sm", delay: "1.2s", duration: "2.3s" },
  { id: 35, left: "20%", top: "35%", size: "md", delay: "3.4s", duration: "3.8s" },
  { id: 36, left: "38%", top: "55%", size: "sm", delay: "0.7s", duration: "2.9s" },
  { id: 37, left: "60%", top: "48%", size: "lg", delay: "2.3s", duration: "4.2s" },
  { id: 38, left: "77%", top: "30%", size: "md", delay: "1.0s", duration: "3.4s" },
  { id: 39, left: "92%", top: "40%", size: "sm", delay: "3.6s", duration: "2.7s" },
];

const SHOOTING_STARS = [
  { id: 0, left: "60%", top: "8%", delay: "2s", duration: "1.8s" },
  { id: 1, left: "40%", top: "15%", delay: "8s", duration: "1.5s" },
  { id: 2, left: "75%", top: "5%", delay: "14s", duration: "2.0s" },
];

function NightSky() {
  return (
    <div className="night-sky">
      {/* Stars */}
      {NIGHT_STARS.map((star) => (
        <div
          key={`star-${star.id}`}
          className={`night-star ${star.size === "lg" ? "night-star-lg" : star.size === "sm" ? "night-star-sm" : ""}`}
          style={{
            left: star.left,
            top: star.top,
            "--twinkle-delay": star.delay,
            "--twinkle-duration": star.duration,
          } as React.CSSProperties}
        />
      ))}

      {/* Shooting Stars */}
      {SHOOTING_STARS.map((ss) => (
        <div
          key={`shoot-${ss.id}`}
          className="shooting-star"
          style={{
            left: ss.left,
            top: ss.top,
            "--fall-delay": ss.delay,
            "--fall-duration": ss.duration,
          } as React.CSSProperties}
        />
      ))}

      {/* Moon */}
      <div className="moon">
        <div className="moon-crater moon-crater-1" />
        <div className="moon-crater moon-crater-2" />
        <div className="moon-crater moon-crater-3" />
      </div>
    </div>
  );
}

/* ============================================================
   SLEEPING UPIN & IPIN (Dark Mode)
   ============================================================ */

function SleepingUpinIpin() {
  return (
    <div className="sleeping-characters">
      {/* Sleeping Upin */}
      <div className="sleeping-character">
        <div className="sleeping-head sleeping-head-upin">
          <div className="sleeping-hair-upin" />
          <div className="sleeping-eye sleeping-eye-left" />
          <div className="sleeping-eye sleeping-eye-right" />
        </div>
        <div className="sleeping-body sleeping-body-upin" />
        {/* Blanket */}
        <div className="sleeping-blanket sleeping-blanket-upin" />
        <div className="sleeping-legs">
          <div className="sleeping-leg" />
          <div className="sleeping-leg" />
        </div>
        {/* Zzz bubbles */}
        <div className="zzz-bubble zzz-bubble-1">
          <span className="zzz-inner">Z</span>
        </div>
        <div className="zzz-bubble zzz-bubble-2">
          <span className="zzz-inner">z</span>
        </div>
        <div className="zzz-bubble zzz-bubble-3">
          <span className="zzz-inner">z</span>
        </div>
        {/* Extra Zzz bubble */}
        <div className="zzz-bubble" style={{ width: 16, height: 16, top: -8, right: -28, animationDelay: "2.4s" }}>
          <span className="zzz-inner" style={{ fontSize: 8 }}>z</span>
        </div>
        {/* 💤 emoji effect */}
        <span className="absolute -top-6 -right-8 text-sm" style={{ animation: "sleep-zzz-float 4s ease-in-out infinite", animationDelay: "1.2s", opacity: 0.8 }}>💤</span>
      </div>
      {/* Sleeping Ipin */}
      <div className="sleeping-character sleeping-character-ipin">
        <div className="sleeping-head sleeping-head-ipin">
          <div className="sleeping-hair-ipin sleeping-hair-ipin-left" />
          <div className="sleeping-hair-ipin sleeping-hair-ipin-right" />
          <div className="sleeping-eye sleeping-eye-left" />
          <div className="sleeping-eye sleeping-eye-right" />
        </div>
        <div className="sleeping-body sleeping-body-ipin" />
        {/* Blanket */}
        <div className="sleeping-blanket sleeping-blanket-ipin" />
        <div className="sleeping-legs">
          <div className="sleeping-leg" />
          <div className="sleeping-leg" />
        </div>
        {/* Zzz bubbles */}
        <div className="zzz-bubble zzz-bubble-1">
          <span className="zzz-inner">Z</span>
        </div>
        <div className="zzz-bubble zzz-bubble-2">
          <span className="zzz-inner">z</span>
        </div>
        <div className="zzz-bubble zzz-bubble-3">
          <span className="zzz-inner">z</span>
        </div>
        {/* Extra Zzz bubble */}
        <div className="zzz-bubble" style={{ width: 16, height: 16, top: -8, right: -28, animationDelay: "2.9s" }}>
          <span className="zzz-inner" style={{ fontSize: 8 }}>z</span>
        </div>
        {/* 💤 emoji effect */}
        <span className="absolute -top-6 -right-8 text-sm" style={{ animation: "sleep-zzz-float 4s ease-in-out infinite", animationDelay: "1.8s", opacity: 0.8 }}>💤</span>
      </div>
    </div>
  );
}

/* ============================================================
   RAIN ANIMATION (Rain Mode)
   ============================================================ */

// Deterministic rain drop positions to avoid hydration mismatch — HEAVY RAIN
const RAIN_DROPS = [
  { id: 0, left: "3%", height: "18px", delay: "0s", duration: "0.6s", thick: false },
  { id: 1, left: "8%", height: "22px", delay: "0.15s", duration: "0.55s", thick: true },
  { id: 2, left: "14%", height: "16px", delay: "0.4s", duration: "0.65s", thick: false },
  { id: 3, left: "20%", height: "20px", delay: "0.08s", duration: "0.5s", thick: true },
  { id: 4, left: "26%", height: "14px", delay: "0.32s", duration: "0.7s", thick: false },
  { id: 5, left: "32%", height: "24px", delay: "0.55s", duration: "0.45s", thick: true },
  { id: 6, left: "38%", height: "16px", delay: "0.2s", duration: "0.6s", thick: false },
  { id: 7, left: "44%", height: "20px", delay: "0.45s", duration: "0.55s", thick: true },
  { id: 8, left: "50%", height: "18px", delay: "0.1s", duration: "0.62s", thick: true },
  { id: 9, left: "56%", height: "22px", delay: "0.38s", duration: "0.48s", thick: false },
  { id: 10, left: "62%", height: "16px", delay: "0.52s", duration: "0.68s", thick: true },
  { id: 11, left: "68%", height: "20px", delay: "0.05s", duration: "0.52s", thick: false },
  { id: 12, left: "74%", height: "24px", delay: "0.28s", duration: "0.44s", thick: true },
  { id: 13, left: "80%", height: "14px", delay: "0.62s", duration: "0.72s", thick: false },
  { id: 14, left: "86%", height: "18px", delay: "0.18s", duration: "0.58s", thick: true },
  { id: 15, left: "92%", height: "22px", delay: "0.42s", duration: "0.47s", thick: false },
  { id: 16, left: "97%", height: "16px", delay: "0.58s", duration: "0.64s", thick: true },
  { id: 17, left: "5%", height: "20px", delay: "0.7s", duration: "0.53s", thick: true },
  { id: 18, left: "11%", height: "18px", delay: "0.25s", duration: "0.59s", thick: false },
  { id: 19, left: "17%", height: "24px", delay: "0.48s", duration: "0.46s", thick: true },
  { id: 20, left: "23%", height: "16px", delay: "0.65s", duration: "0.66s", thick: false },
  { id: 21, left: "29%", height: "22px", delay: "0.12s", duration: "0.51s", thick: true },
  { id: 22, left: "35%", height: "18px", delay: "0.35s", duration: "0.61s", thick: false },
  { id: 23, left: "41%", height: "20px", delay: "0.72s", duration: "0.56s", thick: true },
  { id: 24, left: "47%", height: "16px", delay: "0.22s", duration: "0.68s", thick: false },
  { id: 25, left: "53%", height: "22px", delay: "0.5s", duration: "0.49s", thick: true },
  { id: 26, left: "59%", height: "18px", delay: "0.15s", duration: "0.63s", thick: false },
  { id: 27, left: "65%", height: "24px", delay: "0.68s", duration: "0.45s", thick: true },
  { id: 28, left: "71%", height: "16px", delay: "0.3s", duration: "0.65s", thick: false },
  { id: 29, left: "77%", height: "20px", delay: "0.55s", duration: "0.54s", thick: true },
  { id: 30, left: "83%", height: "22px", delay: "0.08s", duration: "0.5s", thick: true },
  { id: 31, left: "89%", height: "18px", delay: "0.42s", duration: "0.57s", thick: false },
  { id: 32, left: "1%", height: "20px", delay: "0.75s", duration: "0.55s", thick: true },
  { id: 33, left: "7%", height: "18px", delay: "0.33s", duration: "0.6s", thick: false },
  { id: 34, left: "13%", height: "22px", delay: "0.58s", duration: "0.5s", thick: true },
  { id: 35, left: "19%", height: "16px", delay: "0.85s", duration: "0.67s", thick: false },
  { id: 36, left: "25%", height: "24px", delay: "0.4s", duration: "0.48s", thick: true },
  { id: 37, left: "31%", height: "20px", delay: "0.18s", duration: "0.58s", thick: false },
  { id: 38, left: "37%", height: "18px", delay: "0.62s", duration: "0.63s", thick: true },
  { id: 39, left: "43%", height: "22px", delay: "0.28s", duration: "0.52s", thick: false },
  { id: 40, left: "49%", height: "20px", delay: "0.72s", duration: "0.47s", thick: true },
  { id: 41, left: "55%", height: "16px", delay: "0.45s", duration: "0.59s", thick: true },
  { id: 42, left: "61%", height: "24px", delay: "0.08s", duration: "0.44s", thick: false },
  { id: 43, left: "67%", height: "18px", delay: "0.55s", duration: "0.55s", thick: true },
  { id: 44, left: "73%", height: "22px", delay: "0.32s", duration: "0.5s", thick: false },
  { id: 45, left: "79%", height: "20px", delay: "0.78s", duration: "0.57s", thick: true },
  { id: 46, left: "85%", height: "16px", delay: "0.22s", duration: "0.63s", thick: false },
  { id: 47, left: "91%", height: "24px", delay: "0.48s", duration: "0.46s", thick: true },
  { id: 48, left: "96%", height: "18px", delay: "0.65s", duration: "0.55s", thick: false },
  { id: 49, left: "4%", height: "22px", delay: "0.82s", duration: "0.49s", thick: true },
  { id: 50, left: "16%", height: "18px", delay: "0.12s", duration: "0.58s", thick: true },
  { id: 51, left: "28%", height: "20px", delay: "0.58s", duration: "0.53s", thick: false },
  { id: 52, left: "40%", height: "24px", delay: "0.35s", duration: "0.45s", thick: true },
  { id: 53, left: "52%", height: "16px", delay: "0.75s", duration: "0.62s", thick: false },
  { id: 54, left: "64%", height: "22px", delay: "0.42s", duration: "0.48s", thick: true },
  { id: 55, left: "76%", height: "18px", delay: "0.18s", duration: "0.56s", thick: false },
  { id: 56, left: "88%", height: "20px", delay: "0.68s", duration: "0.51s", thick: true },
  { id: 57, left: "95%", height: "22px", delay: "0.05s", duration: "0.47s", thick: false },
];

const LIGHTNING_FLASHES = [
  { id: 0, duration: "10s", delay: "0s" },
  { id: 1, duration: "13s", delay: "8s" },
  { id: 2, duration: "11s", delay: "4s" },
];

const LIGHTNING_BOLTS = [
  { id: 0, left: "30%", top: "5%", duration: "12s", delay: "2s" },
  { id: 1, left: "65%", top: "3%", duration: "15s", delay: "9s" },
];

const PUDDLES = [
  { id: 0, left: "15%", delay: "0s" },
  { id: 1, left: "40%", delay: "0.7s" },
  { id: 2, left: "70%", delay: "1.4s" },
  { id: 3, left: "85%", delay: "0.3s" },
];

function RainAnimation() {
  return (
    <div className="rain-sky">
      {/* Clouds */}
      <div className="rain-cloud rain-cloud-1" />
      <div className="rain-cloud rain-cloud-2" />
      <div className="rain-cloud rain-cloud-3" />

      {/* Rain Drops */}
      {RAIN_DROPS.map((drop) => (
        <div
          key={`rain-${drop.id}`}
          className={`rain-drop ${drop.thick ? "rain-drop-thick" : ""}`}
          style={{
            left: drop.left,
            height: drop.height,
            "--rain-delay": drop.delay,
            "--rain-duration": drop.duration,
          } as React.CSSProperties}
        />
      ))}

      {/* Lightning Flashes */}
      {LIGHTNING_FLASHES.map((flash) => (
        <div
          key={`flash-${flash.id}`}
          className="lightning-flash"
          style={{
            "--lightning-delay": flash.delay,
            "--lightning-duration": flash.duration,
          } as React.CSSProperties}
        />
      ))}

      {/* Lightning Bolts */}
      {LIGHTNING_BOLTS.map((bolt) => (
        <div
          key={`bolt-${bolt.id}`}
          className="lightning-bolt"
          style={{
            left: bolt.left,
            top: bolt.top,
            "--bolt-delay": bolt.delay,
            "--bolt-duration": bolt.duration,
          } as React.CSSProperties}
        />
      ))}

      {/* Trees — BIG with trunks */}
      <div className="tree-container tree-1">
        <div className="tree-top" />
        <div className="tree-top tree-top-2" />
        <div className="tree-trunk" />
      </div>
      <div className="tree-container tree-2">
        <div className="tree-top" />
        <div className="tree-top tree-top-2" />
        <div className="tree-trunk" />
      </div>
      <div className="tree-container tree-3">
        <div className="tree-top" />
        <div className="tree-top tree-top-2" />
        <div className="tree-trunk" />
      </div>
      <div className="tree-container tree-4">
        <div className="tree-top" />
        <div className="tree-top tree-top-2" />
        <div className="tree-trunk" />
      </div>

      {/* Ground terrain */}
      <div className="rain-ground" />

      {/* Grass details */}
      <div className="rain-grass" style={{ left: "8%" } as React.CSSProperties} />
      <div className="rain-grass" style={{ left: "18%", height: "10px" } as React.CSSProperties} />
      <div className="rain-grass" style={{ left: "35%", height: "14px" } as React.CSSProperties} />
      <div className="rain-grass" style={{ left: "55%", height: "11px" } as React.CSSProperties} />
      <div className="rain-grass" style={{ left: "72%", height: "13px" } as React.CSSProperties} />
      <div className="rain-grass" style={{ left: "88%", height: "10px" } as React.CSSProperties} />
      <div className="rain-grass" style={{ left: "95%", height: "12px" } as React.CSSProperties} />

      {/* Umbrella floating icon */}
      <div className="umbrella-icon">☂</div>

      {/* Puddle ripples */}
      {PUDDLES.map((puddle) => (
        <div
          key={`puddle-${puddle.id}`}
          className="puddle"
          style={{
            left: puddle.left,
            "--puddle-delay": puddle.delay,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

/* ============================================================
   UMBRELLA UPIN & IPIN (Rain Mode)
   ============================================================ */

function UmbrellaUpinIpin() {
  return (
    <div className="umbrella-characters">
      {/* Upin with yellow umbrella */}
      <div className="umbrella-character">
        {/* Umbrella */}
        <div style={{ position: "relative" }}>
          <div className="umbrella-top umbrella-top-upin">
            <div className="umbrella-handle" />
            <div className="umbrella-hook" />
          </div>
        </div>
        {/* Rain drops around */}
        <div className="umbrella-rain-drop" style={{ left: "-8px", top: "0px", animationDelay: "0.1s" } as React.CSSProperties} />
        <div className="umbrella-rain-drop" style={{ right: "-6px", top: "5px", animationDelay: "0.3s" } as React.CSSProperties} />
        <div className="umbrella-rain-drop" style={{ left: "2px", top: "-2px", animationDelay: "0.5s" } as React.CSSProperties} />
        {/* Head */}
        <div className="walk-head walk-head-upin">
          <div className="walk-hair-upin" />
          <div className="walk-eye walk-eye-left" />
          <div className="walk-eye walk-eye-right" />
          <div className="walk-mouth" />
        </div>
        {/* Body */}
        <div className="walk-body walk-body-upin" />
        {/* Legs */}
        <div className="walk-legs">
          <div className="walk-leg walk-leg-left" />
          <div className="walk-leg walk-leg-right" />
        </div>
      </div>

      {/* Ipin with green umbrella */}
      <div className="umbrella-character umbrella-character-ipin">
        {/* Umbrella */}
        <div style={{ position: "relative" }}>
          <div className="umbrella-top umbrella-top-ipin">
            <div className="umbrella-handle" />
            <div className="umbrella-hook" />
          </div>
        </div>
        {/* Rain drops around */}
        <div className="umbrella-rain-drop" style={{ left: "-6px", top: "2px", animationDelay: "0.2s" } as React.CSSProperties} />
        <div className="umbrella-rain-drop" style={{ right: "-8px", top: "-3px", animationDelay: "0.4s" } as React.CSSProperties} />
        <div className="umbrella-rain-drop" style={{ left: "4px", top: "1px", animationDelay: "0.6s" } as React.CSSProperties} />
        {/* Head */}
        <div className="walk-head walk-head-ipin">
          <div className="walk-hair-ipin walk-hair-ipin-left" />
          <div className="walk-hair-ipin walk-hair-ipin-right" />
          <div className="walk-eye walk-eye-left" />
          <div className="walk-eye walk-eye-right" />
          <div className="walk-mouth" />
        </div>
        {/* Body */}
        <div className="walk-body walk-body-ipin" />
        {/* Legs */}
        <div className="walk-legs">
          <div className="walk-leg walk-leg-left" />
          <div className="walk-leg walk-leg-right" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   HALLOWEEN ANIMATION (Halloween Mode)
   ============================================================ */

const HALLOWEEN_GHOSTS = [
  { id: 0, left: "15%", top: "20%", delay: "0s", duration: "6s", scale: 1 },
  { id: 1, left: "70%", top: "30%", delay: "2s", duration: "7s", scale: 0.8 },
  { id: 2, left: "40%", top: "10%", delay: "4s", duration: "5s", scale: 1.2 },
  { id: 3, left: "85%", top: "50%", delay: "1s", duration: "8s", scale: 0.7 },
  { id: 4, left: "25%", top: "60%", delay: "3s", duration: "6.5s", scale: 0.9 },
];

const HALLOWEEN_BATS = [
  { id: 0, top: "12%", delay: "0s", duration: "10s" },
  { id: 1, top: "25%", delay: "4s", duration: "12s" },
  { id: 2, top: "8%", delay: "8s", duration: "9s" },
];

const HALLOWEEN_BLOOD_DRIPS = [
  { id: 0, left: "5%", delay: "0s", duration: "5s", width: "3px" },
  { id: 1, left: "18%", delay: "2s", duration: "4s", width: "4px" },
  { id: 2, left: "35%", delay: "1s", duration: "6s", width: "2px" },
  { id: 3, left: "52%", delay: "3s", duration: "5s", width: "3px" },
  { id: 4, left: "68%", delay: "0.5s", duration: "4.5s", width: "4px" },
  { id: 5, left: "82%", delay: "2.5s", duration: "5.5s", width: "2px" },
  { id: 6, left: "92%", delay: "1.5s", duration: "4s", width: "3px" },
];

const HALLOWEEN_SCARY_EYES = [
  { id: 0, left: "8%", top: "35%", delay: "0s" },
  { id: 1, right: "12%", top: "45%", delay: "3s" },
  { id: 2, left: "45%", top: "20%", delay: "6s" },
];

const HALLOWEEN_PUMPKINS = [
  { id: 0, left: "10%", bottom: "60px", scale: 1 },
  { id: 1, right: "15%", bottom: "60px", scale: 0.8 },
];

function HalloweenAnimation() {
  return (
    <div className="halloween-sky">
      {/* Fog layers */}
      <div className="halloween-fog" />
      <div className="halloween-fog-2" />

      {/* Lightning flashes (reuse rain animation) */}
      {LIGHTNING_FLASHES.map((flash) => (
        <div
          key={`hflash-${flash.id}`}
          className="lightning-flash"
          style={{
            "--lightning-delay": flash.delay,
            "--lightning-duration": flash.duration,
          } as React.CSSProperties}
        />
      ))}

      {/* Ghosts */}
      {HALLOWEEN_GHOSTS.map((ghost) => (
        <div
          key={`ghost-${ghost.id}`}
          className="ghost"
          style={{
            left: ghost.left,
            top: ghost.top,
            animationDelay: ghost.delay,
            animationDuration: ghost.duration,
            transform: `scale(${ghost.scale})`,
          }}
        >
          <div className="ghost-eye ghost-eye-left" />
          <div className="ghost-eye ghost-eye-right" />
          <div className="ghost-mouth" />
        </div>
      ))}

      {/* Bats */}
      {HALLOWEEN_BATS.map((bat) => (
        <div
          key={`bat-${bat.id}`}
          className="bat"
          style={{
            top: bat.top,
            animationDelay: bat.delay,
            animationDuration: bat.duration,
          }}
        />
      ))}

      {/* Blood drips */}
      {HALLOWEEN_BLOOD_DRIPS.map((drip) => (
        <div
          key={`blood-${drip.id}`}
          className="blood-drip"
          style={{
            left: drip.left,
            animationDelay: drip.delay,
            animationDuration: drip.duration,
            width: drip.width,
          }}
        />
      ))}

      {/* Scary eyes */}
      {HALLOWEEN_SCARY_EYES.map((eyes) => (
        <div
          key={`eyes-${eyes.id}`}
          className="scary-eyes"
          style={{
            left: "left" in eyes ? eyes.left : undefined,
            right: "right" in eyes ? eyes.right : undefined,
            top: eyes.top,
            animationDelay: eyes.delay,
          }}
        >
          <div className="scary-eye" />
          <div className="scary-eye" />
        </div>
      ))}

      {/* Spider webs (corners) */}
      <div className="spider-web" style={{ top: 0, left: 0 }} />
      <div className="spider-web" style={{ top: 0, right: 0, transform: "scaleX(-1)" }} />

      {/* Pumpkins on ground */}
      {HALLOWEEN_PUMPKINS.map((p) => (
        <div
          key={`pumpkin-${p.id}`}
          className="pumpkin"
          style={{
            left: "left" in p ? p.left : undefined,
            right: "right" in p ? p.right : undefined,
            bottom: p.bottom,
            transform: `scale(${p.scale})`,
          }}
        >
          <div className="pumpkin-stem" />
          <div className="pumpkin-eye pumpkin-eye-left" />
          <div className="pumpkin-eye pumpkin-eye-right" />
          <div className="pumpkin-mouth" />
        </div>
      ))}

      {/* Ground */}
      <div className="halloween-ground" />
    </div>
  );
}

/* ============================================================
   SCARED UPIN & IPIN (Halloween Mode)
   ============================================================ */

function ScaredUpinIpin() {
  return (
    <div className="scared-characters">
      {/* Ghost chasing from behind */}
      <div className="chasing-ghost">
        <div className="ghost-eye ghost-eye-left" />
        <div className="ghost-eye ghost-eye-right" />
        <div className="ghost-mouth" />
      </div>

      {/* Upin running scared */}
      <div className="scared-character scared-character-upin">
        {/* Sweat drop */}
        <div className="scared-sweat" />
        {/* Head */}
        <div className="scared-head scared-head-upin">
          <div className="scared-hair-upin" />
          <div className="scared-eye scared-eye-left scared-eye-open" />
          <div className="scared-eye scared-eye-right scared-eye-open" />
          <div className="scared-mouth-open" />
        </div>
        {/* Body */}
        <div className="scared-body scared-body-upin" />
        {/* Arms flailing */}
        <div className="scared-arms">
          <div className="scared-arm scared-arm-left" />
          <div className="scared-arm scared-arm-right" />
        </div>
        {/* Legs */}
        <div className="scared-legs">
          <div className="scared-leg scared-leg-left" />
          <div className="scared-leg scared-leg-right" />
        </div>
      </div>

      {/* Ipin running scared */}
      <div className="scared-character scared-character-ipin">
        {/* Sweat drop */}
        <div className="scared-sweat" />
        {/* Head */}
        <div className="scared-head scared-head-ipin">
          <div className="scared-hair-ipin scared-hair-ipin-left" />
          <div className="scared-hair-ipin scared-hair-ipin-right" />
          <div className="scared-eye scared-eye-left scared-eye-open" />
          <div className="scared-eye scared-eye-right scared-eye-open" />
          <div className="scared-mouth-open" />
        </div>
        {/* Body */}
        <div className="scared-body scared-body-ipin" />
        {/* Arms flailing */}
        <div className="scared-arms">
          <div className="scared-arm scared-arm-left" />
          <div className="scared-arm scared-arm-right" />
        </div>
        {/* Legs */}
        <div className="scared-legs">
          <div className="scared-leg scared-leg-left" />
          <div className="scared-leg scared-leg-right" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   HERO — BANNER
   ============================================================ */

function Hero({ slogan, sloganEnabled, bannerUrls, bannerEnabled, bannerInterval }: { 
  slogan?: string; 
  sloganEnabled?: boolean;
  bannerUrls?: string[];
  bannerEnabled?: boolean;
  bannerInterval?: number;
}) {
  const { theme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [currentBanner, setCurrentBanner] = useState(0);
  
  const isDark = mounted && theme === "dark";
  const isRain = mounted && theme === "rain";
  const isHalloween = mounted && theme === "halloween";
  
  // Collect valid banner URLs
  const validBanners = bannerUrls?.filter(url => url && url.trim()) || [];
  const hasBanners = bannerEnabled && validBanners.length > 0;
  
  // Auto-slide
  useEffect(() => {
    if (!hasBanners || validBanners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentBanner(prev => (prev + 1) % validBanners.length);
    }, (bannerInterval || 4) * 1000);
    return () => clearInterval(interval);
  }, [hasBanners, validBanners.length, bannerInterval]);
  
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
      className="relative overflow-hidden border-b-[3px] border-border"
    >
      {/* Banner Background - Carousel */}
      <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-[4px_4px_0px_var(--neo-shadow)] mx-auto" style={{ aspectRatio: '3/1' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={hasBanners ? validBanners[currentBanner] : 'default'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0"
          >
            <img 
              src={hasBanners ? validBanners[currentBanner] : "/upinpay-banner.png"} 
              alt={`UpinPay Banner ${currentBanner + 1}`} 
              className="w-full h-full object-cover object-center"
              onError={(e) => { const t = e.target as HTMLImageElement; t.style.display="none"; }}
            />
          </motion.div>
        </AnimatePresence>
        
        {/* Stormy overlay for rain mode */}
        {isRain && <div className="rain-stormy-overlay" />}
        {/* Dark horror overlay for halloween mode */}
        {isHalloween && <div className="halloween-overlay" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" suppressHydrationWarning />
        <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-transparent to-transparent" suppressHydrationWarning />
        
        {/* Banner indicators (dots) */}
        {hasBanners && validBanners.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {validBanners.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentBanner(idx)}
                className={`w-2 h-2 rounded-full transition-all ${idx === currentBanner ? 'bg-white w-4' : 'bg-white/40'}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Sun animation (light mode only) */}
      {mounted && !isDark && !isRain && !isHalloween && <SunAnimation />}

      {/* Tagline overlay */}
      <div className="px-4 pb-2 pt-3 bg-gradient-to-t from-background via-background/70 to-transparent -mt-8 relative z-10">
        <motion.h2 initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
          className="font-baloo text-lg sm:text-2xl font-bold text-foreground drop-shadow-sm"
        >
          {isHalloween ? "Malam Yang Seram... Bayar QRIS Jangan Lupa!" : isRain ? "Hujan-Hujan, Bayar QRIS Je!" : "Bayar QRIS, Senang Je!"}
        </motion.h2>
        <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}
          className="font-poppins text-[10px] sm:text-xs font-semibold text-muted-foreground"
        >
          {isHalloween ? "Jangan takut... pembayaran tetap aman bersama UpinPay" : isRain ? "Meski hujan, tetap bisa bayar dengan aman" : "Pembayaran cepat, aman, dan otomatis"}
        </motion.p>
        {/* Slogan display */}
        {sloganEnabled && slogan && (
          <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }}
            className="font-baloo text-xs sm:text-sm font-bold text-primary mt-1"
          >
            ✨ {slogan}
          </motion.p>
        )}
      </div>

      {/* Umbrella Upin & Ipin (rain mode) */}
      {isRain && <UmbrellaUpinIpin />}
      {/* Scared Upin & Ipin (halloween mode) */}
      {isHalloween && <ScaredUpinIpin />}
    </motion.section>
  );
}

/* ============================================================
   PAYMENT FORM — QRIS V1, WITH COUNTRY SELECTOR
   ============================================================ */

function PaymentForm({ publicSettings }: { publicSettings?: Record<string, string> } = {}) {
  const {
    amount, setAmount,
    customerInfo, setCustomerInfo,
    setStatus, setPaymentData, setView, setError,
    setSelectedMethod, country,
  } = useUpinPayStore();

  const [isLoading, setIsLoading] = useState(false);
  const [customAmount, setCustomAmount] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const countryConfig = COUNTRY_CONFIG[country];
  const quickAmounts = country === "MY" ? QUICK_AMOUNTS_MYR : QUICK_AMOUNTS_IDR;
  const currencySymbol = country === "MY" ? "RM" : "Rp";

  useEffect(() => { setSelectedMethod("QRIS"); }, [setSelectedMethod]);

  useEffect(() => {
    setCustomAmount("");
  }, [country]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!customerInfo.name.trim()) errs.name = "Nama wajib diisi!";
    if (!customerInfo.phone.trim()) errs.phone = country === "MY" ? "No. telefon wajib diisi!" : "No. WhatsApp wajib diisi!";
    else {
      const phone = customerInfo.phone.replace(/[\s\-]/g, "");
      // Validate against country-specific regex
      if (!COUNTRY_CONFIG[country].phoneRegex.test(phone)) {
        errs.phone = country === "MY"
          ? "Format tidak valid! Gunakan +60xxxxxxxxxx"
          : "Format tidak valid! Gunakan 08xxxxxxxxxx";
      }
      // Cross-validation: ID number can't be used for MY and vice versa
      if (country === "MY") {
        // If number starts with 08 or +62 or 62, it's an Indonesian number — not valid for MY
        if (/^(08|\+62|62)/.test(phone)) {
          errs.phone = "Gunakan format +60 untuk Malaysia!";
        }
      } else {
        // If number starts with +60 or 60 or 01, it's a Malaysian number — not valid for ID
        if (/^(\+60|60|01)/.test(phone)) {
          errs.phone = "Gunakan format 08xxx untuk Indonesia!";
        }
      }
    }
    const finalAmount = customAmount ? parseInt(customAmount) : amount;
    if (!finalAmount || finalAmount < 1) errs.amount = country === "MY" ? "Masukkan jumlah pembayaran!" : "Masukkan nominal pembayaran!";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleGeneratePayment = async () => {
    if (!validate()) return;
    setIsLoading(true); setError(null);
    try {
      const finalAmount = customAmount ? parseInt(customAmount) : amount;
      const idrAmount = country === "MY" ? Math.round(finalAmount * EXCHANGE_RATE_IDR_TO_MYR) : finalAmount;

      setStatus("loading");
      const response = await fetch("/api/payment/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          version: "v1",
          amount: idrAmount,
          useUniqueCode: true,
          packageIds: ["com.orderkuota.app"],
          expiredInMinutes: parseInt(publicSettings?.qris_expiry_minutes || "") || QRIS_EXPIRY_MINUTES_DEFAULT,
          customerName: customerInfo.name,
          customerPhone: customerInfo.phone,
          country: country,
          currency: countryConfig.currency,
          displayAmount: country === "MY" ? finalAmount : undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error || "Gagal membuat pembayaran");

      const paymentDataWithCountry = {
        ...data.data,
        country: country,
        currency: countryConfig.currency,
        displayAmount: country === "MY" ? finalAmount : undefined,
      };
      setPaymentData(paymentDataWithCountry);
      setStatus("pending");
      setView("payment");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
      setStatus("error");
    } finally { setIsLoading(false); }
  };

  const handleQuickAmount = (amt: number) => {
    setAmount(amt);
    setCustomAmount(String(amt));
    if (errors.amount) setErrors({ ...errors, amount: "" });
  };

  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
      className="max-w-lg mx-auto px-4 py-6 space-y-5"
    >
      {/* Greeting card */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="relative neo-card bg-card p-0 overflow-hidden"
      >
        <div className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-xl border-2 border-border bg-primary flex items-center justify-center shadow-[2px_2px_0px_var(--neo-shadow)] shrink-0">
            <span className="font-baloo text-lg">{countryConfig.flag}</span>
          </div>
          <div className="flex-1">
            <p className="font-baloo text-sm font-bold text-foreground">
              {country === "MY" ? "Hai! Nak bayar apa hari ini?" : "Hai! Mau bayar apa hari ini?"}
            </p>
            <p className="font-poppins text-[10px] font-semibold text-muted-foreground">
              {country === "MY" ? "Isi data, scan QR — senang je!" : "Isi data di bawah, terus scan QR — gampang je!"}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Country Selector */}
      <CountrySelector />

      {/* QRIS V1 Badge */}
      <div className="neo-card bg-[#4CAF50]/5 p-4 flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl border-2 border-border bg-[#4CAF50] flex items-center justify-center shadow-[2px_2px_0px_var(--neo-shadow)]">
          <QrCode className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <p className="font-baloo text-sm font-bold text-foreground">Pembayaran via QRIS V1</p>
          <p className="font-poppins text-[10px] font-semibold text-muted-foreground">
            {country === "MY"
              ? "Scan QR dari e-wallet mana-mana — TnG, Boost, GrabPay, dll"
              : "Scan QR dari e-wallet manapun — DANA, OVO, GoPay, ShopeePay, dll"}
          </p>
        </div>
        <div className="px-2 py-1 rounded-full bg-[#4CAF50] text-white text-[9px] font-bold border border-border">V1</div>
      </div>

      {/* Customer Info */}
      <div className="neo-card bg-card p-4 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <User className="w-4 h-4 text-[#3B82F6]" />
          <span className="font-baloo text-sm font-bold text-foreground">
            {country === "MY" ? "Data Pembayar *" : "Data Pembayar *"}
          </span>
        </div>
        <div>
          <label className="font-poppins text-xs font-semibold text-foreground mb-1 block">
            Nama <span className="text-red-500">*</span> <span className="text-muted-foreground font-normal">(bisa &quot;Anonim&quot;)</span>
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="text" placeholder={country === "MY" ? "Nama anda atau 'Anonim'..." : "Nama kamu atau 'Anonim'..."} value={customerInfo.name}
              onChange={(e) => { setCustomerInfo({ name: e.target.value }); if(errors.name) setErrors({...errors, name: ""}); }}
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border-2 font-poppins text-sm font-medium text-[#111111] dark:text-foreground placeholder:text-muted-foreground bg-card focus:outline-none focus:ring-2 focus:ring-primary ${errors.name ? "border-red-400 bg-red-50/50 dark:bg-red-900/20 dark:text-foreground" : "border-border bg-[var(--neo-input-bg)] dark:text-foreground"}`}
            />
          </div>
          {errors.name && <p className="text-red-500 text-[10px] font-poppins font-semibold mt-1">{errors.name}</p>}
          <div className="flex gap-2 mt-2">
            <button onClick={() => setCustomerInfo({ name: "Anonim" })}
              className="neo-card-sm px-2.5 py-1 bg-muted text-foreground text-[10px] font-bold hover:bg-primary/30 transition-all">
              Anonim
            </button>
          </div>
        </div>
        <div>
          <label className="font-poppins text-xs font-semibold text-foreground mb-1 block">
            {country === "MY" ? "No. Telefon (WhatsApp)" : "No. WhatsApp"} <span className="text-red-500">*</span>
            <span className="ml-1 text-[10px] font-normal text-muted-foreground">
              ({country === "MY" ? "+60xxx" : "08xxx"})
            </span>
          </label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="tel" placeholder={countryConfig.phonePlaceholder} value={customerInfo.phone}
              onChange={(e) => { setCustomerInfo({ phone: e.target.value }); if(errors.phone) setErrors({...errors, phone: ""}); }}
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border-2 font-poppins text-sm font-medium text-[#111111] dark:text-foreground placeholder:text-muted-foreground bg-card focus:outline-none focus:ring-2 focus:ring-primary ${errors.phone ? "border-red-400 bg-red-50/50 dark:bg-red-900/20 dark:text-foreground" : "border-border bg-[var(--neo-input-bg)] dark:text-foreground"}`}
            />
          </div>
          {errors.phone && <p className="text-red-500 text-[10px] font-poppins font-semibold mt-1">{errors.phone}</p>}
        </div>
      </div>

      {/* Amount Selection */}
      <div className="neo-card bg-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Banknote className="w-4 h-4 text-[#4CAF50]" />
          <span className="font-baloo text-sm font-bold text-foreground">
            {country === "MY" ? "Jumlah Pembayaran" : "Nominal Pembayaran"}
          </span>
          <span className="ml-auto px-2 py-0.5 rounded-full bg-[#F97316] text-white text-[9px] font-bold border border-border">
            {countryConfig.currency}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2 mb-3">
          {quickAmounts.map((amt) => (
            <button key={amt} onClick={() => handleQuickAmount(amt)}
              className={`neo-card-sm px-1.5 py-2 text-center text-[10px] font-bold transition-all ${
                customAmount === String(amt) ? "bg-[#4CAF50] text-white" : "bg-muted text-[#111111] dark:text-foreground hover:bg-primary/20"
              }`}
            >
              {formatCurrency(amt, country)}
            </button>
          ))}
        </div>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-foreground">{currencySymbol}</span>
          <input type="number" placeholder={country === "MY" ? "Masukkan jumlah..." : "Masukkan nominal..."} value={customAmount}
            onChange={(e) => { setCustomAmount(e.target.value); if(e.target.value) setAmount(parseInt(e.target.value) || 0); if(errors.amount) setErrors({...errors, amount: ""}); }}
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border-2 font-poppins text-sm font-medium text-[#111111] dark:text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-card ${errors.amount ? "border-red-400 bg-red-50/50 dark:bg-red-900/20 dark:text-foreground" : "border-border bg-[var(--neo-input-bg)] dark:text-foreground"}`}
          />
        </div>
        {country === "MY" && customAmount && (
          <p className="font-poppins text-[10px] font-semibold text-muted-foreground mt-2">
            Estimasi IDR: {formatCurrency(parseInt(customAmount) * EXCHANGE_RATE_IDR_TO_MYR, "ID")} (1 MYR = {EXCHANGE_RATE_IDR_TO_MYR.toLocaleString()} IDR)
          </p>
        )}
        {errors.amount && <p className="text-red-500 text-[10px] font-poppins mt-1">{errors.amount}</p>}
      </div>

      {/* QRIS Payment Button */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleGeneratePayment} disabled={isLoading}
          className="w-full neo-btn bg-card py-0 text-foreground flex flex-col items-stretch disabled:opacity-60 disabled:cursor-not-allowed overflow-hidden"
        >
          {isLoading ? (
            <div className="py-4 flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-[#4CAF50]" />
              <span className="font-poppins text-sm font-semibold text-foreground">Memproses...</span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#4CAF50] to-emerald-500">
                <div className="flex items-center gap-2.5">
                  <img src={QRIS_LOGO_URL} alt="QRIS" className="h-10 sm:h-12 w-10 sm:w-12 object-contain rounded-lg"
                    onError={(e) => { const t = e.target as HTMLImageElement; t.style.display="none"; }}
                  />
                  <div className="text-left">
                    <p className="font-baloo text-sm sm:text-base font-bold text-white leading-tight">Bayar via QRIS</p>
                    <p className="font-poppins text-[9px] sm:text-[10px] font-semibold text-white/70">{countryConfig.flag} {countryConfig.currency} • {parseInt(publicSettings?.qris_expiry_minutes || "") || QRIS_EXPIRY_MINUTES_DEFAULT} menit</p>
                  </div>
                </div>
                <div className="neo-card-sm bg-white px-3 py-1.5 flex items-center gap-1">
                  <Banknote className="w-4 h-4 text-[#4CAF50]" />
                  <span className="font-baloo text-sm sm:text-base font-bold text-foreground">
                    {formatCurrency(customAmount ? parseInt(customAmount) || 0 : amount, country)}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 py-2 bg-muted border-t-[3px] border-border">
                <img src={QRIS_LOGO_URL} alt="QRIS UpinPay" className="h-5 sm:h-6 object-contain"
                  onError={(e) => { const t = e.target as HTMLImageElement; t.style.display="none"; }}
                />
              </div>
            </>
          )}
        </motion.button>
      </motion.div>
    </motion.section>
  );
}

/* ============================================================
   CHECK TRANSACTION PAGE
   ============================================================ */

function CheckTransactionPage() {
  const [txId, setTxId] = useState("");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState("");
  const { country } = useUpinPayStore();

  const handleSearch = async () => {
    if (!txId.trim()) { setError("Masukkan Transaction ID!"); return; }
    setIsSearching(true); setError(""); setResult(null);
    try {
      const res = await fetch("/api/payment/check-status", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ transactionId: txId.trim() }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResult(data.data || data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengecek transaksi");
    } finally { setIsSearching(false); }
  };

  const statusVal = (result?.status as string) || "";
  const amountVal = (result?.totalAmount as number) || (result?.amount as number) || 0;

  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
      className="max-w-lg mx-auto px-4 py-6 space-y-5"
    >
      <div className="neo-card bg-card p-5 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Search className="w-5 h-5 text-[#4CAF50]" />
          <h3 className="font-baloo text-lg font-bold text-foreground">Cek Transaksi</h3>
        </div>
        <p className="font-poppins text-xs font-semibold text-muted-foreground">Masukkan Transaction ID untuk mengecek status pembayaran</p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="text" placeholder="Masukkan Transaction ID..." value={txId}
              onChange={(e) => { setTxId(e.target.value); setError(""); }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-border bg-[var(--neo-input-bg)] font-poppins text-sm font-medium text-[#111111] dark:text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              onKeyDown={(e) => { if(e.key === "Enter") handleSearch(); }}
            />
          </div>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleSearch} disabled={isSearching}
            className="neo-btn bg-[#4CAF50] text-white px-4 py-2.5 font-baloo text-sm font-bold flex items-center gap-1.5 disabled:opacity-60">
            {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />} Cek
          </motion.button>
        </div>
        {error && <p className="text-red-500 text-[10px] font-poppins font-semibold">{error}</p>}
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="neo-card bg-card p-5 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <span className="font-baloo text-sm font-bold text-foreground">Hasil Pencarian</span>
            <StatusBadge status={statusVal} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between py-2 border-b border-border/20">
              <span className="font-poppins text-xs font-semibold text-muted-foreground">Transaction ID</span>
              <div className="flex items-center gap-1.5">
                <span className="font-poppins text-xs font-mono font-bold text-foreground max-w-[180px] truncate">{txId}</span>
                <CopyButton text={txId} />
              </div>
            </div>
            {amountVal > 0 && (
              <div className="flex items-center justify-between py-2 border-b border-border/20">
                <span className="font-poppins text-xs font-semibold text-muted-foreground">Nominal</span>
                <span className="font-baloo text-sm font-bold text-[#4CAF50]">{formatCurrency(amountVal, country)}</span>
              </div>
            )}
            <div className="flex items-center justify-between py-2 border-b border-border/20">
              <span className="font-poppins text-xs font-semibold text-muted-foreground">Metode</span>
              <span className="font-poppins text-sm font-bold text-foreground">QRIS V1</span>
            </div>
          </div>
        </motion.div>
      )}
    </motion.section>
  );
}

/* ============================================================
   PAYMENT DETAIL / QRIS SECTION — WITH ENHANCEMENTS & CANCEL
   ============================================================ */

function PaymentDetail({ publicSettings }: { publicSettings?: Record<string, string> } = {}) {
  const {
    paymentData, status, setStatus, setView,
    customerInfo, isPolling, setIsPolling,
    country,
  } = useUpinPayStore();
  const { theme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const isDarkMode = mounted && theme === "dark";

  const qrCanvasRef = useRef<HTMLDivElement>(null);
  const downloadQrRef = useRef<HTMLDivElement>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isQrisOpen, setIsQrisOpen] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const notifySentRef = useRef<Set<string>>(new Set());

  const expiredAt = paymentData?.expiredAt ||
    new Date(Date.now() + (paymentData?.expiredInMinutes || parseInt(publicSettings?.qris_expiry_minutes || "") || QRIS_EXPIRY_MINUTES_DEFAULT) * 60 * 1000).toISOString();

  // Auto open QRIS sampul
  useEffect(() => {
    if (paymentData?.qr_string) {
      const timer = setTimeout(() => setIsQrisOpen(true), 800);
      return () => clearTimeout(timer);
    }
  }, [paymentData?.qr_string]);

  // Send Telegram + WhatsApp notifications (with dedup)
  const sendTelegramNotify = useCallback(async (notifyStatus: string) => {
    const key = `${paymentData?.transactionId}-${notifyStatus}`;
    if (notifySentRef.current.has(key)) return;
    notifySentRef.current.add(key);

    const notifyPayload = {
      transactionId: paymentData?.transactionId,
      amount: paymentData?.originalAmount || paymentData?.totalAmount,
      totalAmount: paymentData?.totalAmount,
      uniqueNominal: paymentData?.uniqueNominal,
      adminFee: paymentData?.adminFee,
      status: notifyStatus,
      customerName: customerInfo.name,
      customerPhone: customerInfo.phone,
      paymentMethod: "QRIS V1",
      country: country,
      currency: COUNTRY_CONFIG[country].currency,
      expiredAt: paymentData?.expiredAt || expiredAt,
      displayAmount: paymentData?.displayAmount || paymentData?.totalAmount,
    };

    // Send both Telegram (text) and WhatsApp (image+text) in parallel
    try {
      await Promise.allSettled([
        fetch("/api/telegram/notify", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(notifyPayload),
        }),
        fetch("/api/whatsapp/notify", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(notifyPayload),
        }),
      ]);
    } catch { /* silent */ }
  }, [paymentData?.transactionId, paymentData?.totalAmount, paymentData?.originalAmount, paymentData?.uniqueNominal, paymentData?.adminFee, paymentData?.displayAmount, paymentData?.expiredAt, expiredAt, customerInfo.name, customerInfo.phone, country]);

  // Send "pending" notification on FIRST mount only
  const pendingNotifySentRef = useRef(false);
  useEffect(() => {
    if (paymentData?.transactionId && status === "pending" && !pendingNotifySentRef.current) {
      pendingNotifySentRef.current = true;
      sendTelegramNotify("pending");
    }
  }, [paymentData?.transactionId, status, sendTelegramNotify]);

  // Handle QRIS expiry from timer
  const handleTimerExpired = useCallback(() => {
    if (status === "paid" || status === "success" || status === "expired") return;
    setStatus("expired");
    setView("expired");
    sendTelegramNotify("expired");
  }, [status, setStatus, setView, sendTelegramNotify]);

  // Auto polling
  useEffect(() => {
    if (!paymentData?.transactionId || status === "paid" || status === "success" || status === "expired") return;
    setIsPolling(true);
    const poll = async () => {
      try {
        const res = await fetch("/api/payment/check-status", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ transactionId: paymentData.transactionId }),
        });
        const data = await res.json();
        if (data.data?.status === "paid" || data.data?.status === "success") {
          setStatus("paid"); setView("success"); setIsPolling(false);
          sendTelegramNotify("success");
          if (pollingRef.current) clearInterval(pollingRef.current);
        } else if (data.data?.status === "expired" || data.data?.status === "cancel") {
          setStatus("expired"); setView("expired"); setIsPolling(false);
          sendTelegramNotify("expired");
          if (pollingRef.current) clearInterval(pollingRef.current);
        }
      } catch {}
    };
    pollingRef.current = setInterval(poll, 3000);
    poll();
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); setIsPolling(false); };
  }, [paymentData?.transactionId, status, setStatus, setView, setIsPolling, sendTelegramNotify]);

  const handleCheckStatus = async () => {
    if (!paymentData?.transactionId || isChecking) return;
    setIsChecking(true);
    try {
      const res = await fetch("/api/payment/check-status", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ transactionId: paymentData.transactionId }) });
      const data = await res.json();
      if (data.data?.status === "paid" || data.data?.status === "success") { setStatus("paid"); setView("success"); }
      else if (data.data?.status === "expired" || data.data?.status === "cancel") { setStatus("expired"); setView("expired"); }
    } catch {} finally { setIsChecking(false); }
  };

  // Cancel payment handler
  const handleCancelPayment = async () => {
    if (!paymentData?.transactionId || isCancelling) return;
    setIsCancelling(true);
    try {
      const res = await fetch("/api/payment/cancel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ transactionId: paymentData.transactionId }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Gagal membatalkan pembayaran");
      setStatus("expired");
      setView("expired");
      sendTelegramNotify("cancel");
    } catch (err) {
      console.error("Cancel payment error:", err);
    } finally {
      setIsCancelling(false);
      setShowCancelDialog(false);
    }
  };

  const handleDownloadQR = () => {
    // Use the hidden download canvas (without cross-origin logo) to avoid tainted canvas error
    const downloadCanvas = downloadQrRef.current?.querySelector("canvas");
    if (!downloadCanvas || !paymentData) return;

    // Create a fresh canvas for the download image
    const finalCanvas = document.createElement("canvas");
    const ctx = finalCanvas.getContext("2d");
    if (!ctx) return;
    finalCanvas.width = 500; finalCanvas.height = 650;

    // White background
    ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, 500, 650);

    // Border
    ctx.strokeStyle = "#111"; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 496, 646);

    // Header bar
    ctx.fillStyle = "#FFD93D"; ctx.fillRect(10, 10, 480, 55);
    ctx.fillStyle = "#111"; ctx.font = "bold 22px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("UpinPay - QRIS V1 Payment", 250, 44);

    // Draw QR code from the hidden canvas (no cross-origin logo, so no tainted canvas)
    try {
      ctx.drawImage(downloadCanvas, 75, 80, 350, 350);
    } catch {
      // Fallback if something still goes wrong
      ctx.fillStyle = "#F3F4F6"; ctx.fillRect(75, 80, 350, 350);
      ctx.fillStyle = "#6B7280"; ctx.font = "16px sans-serif";
      ctx.fillText("QR Code", 250, 260);
    }

    // Amount
    ctx.fillStyle = "#111"; ctx.font = "bold 28px sans-serif";
    ctx.fillText(formatCurrency(paymentData.displayAmount || paymentData.totalAmount, country), 250, 465);

    // Invoice ID
    ctx.font = "13px sans-serif"; ctx.fillStyle = "#666";
    ctx.fillText(`Invoice: ${paymentData.transactionId}`, 250, 495);

    // Customer info
    ctx.font = "12px sans-serif"; ctx.fillStyle = "#888";
    ctx.fillText(`Nama: ${customerInfo.name} | WA: ${customerInfo.phone}`, 250, 520);

    // Country & Currency
    ctx.font = "11px sans-serif"; ctx.fillStyle = "#888";
    ctx.fillText(`${COUNTRY_CONFIG[country].flag} ${COUNTRY_CONFIG[country].label} (${COUNTRY_CONFIG[country].currency})`, 250, 545);

    // Footer
    ctx.fillStyle = "#4CAF50"; ctx.font = "bold 12px sans-serif";
    ctx.fillText("Powered by UpinPay", 250, 620);

    // Export as PNG download
    try {
      const link = document.createElement("a");
      link.download = `UpinPay-QRIS-${paymentData.transactionId.slice(0, 8)}.png`;
      link.href = finalCanvas.toDataURL("image/png");
      link.click();
    } catch (exportError) {
      console.error("Failed to export QR image:", exportError);
    }
  };

  if (!paymentData) return <SkeletonCard />;

  const displayAmount = paymentData.displayAmount
    ? formatCurrency(paymentData.displayAmount, country)
    : formatCurrency(paymentData.totalAmount, country);

  // QRIS Particles data
  const qrParticles = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    color: i % 2 === 0 ? "rgba(76, 175, 80, 0.5)" : "rgba(255, 217, 61, 0.5)",
    tx: `${(Math.random() - 0.5) * 60}px`,
    ty: `${(Math.random() - 0.5) * 60}px`,
    delay: `${i * 0.3}s`,
    left: `${10 + Math.random() * 80}%`,
    top: `${10 + Math.random() * 80}%`,
  }));

  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
      className="max-w-lg mx-auto px-4 py-6 space-y-4"
    >
      <button onClick={() => useUpinPayStore.getState().reset()}
        className="flex items-center gap-1.5 text-foreground font-poppins text-sm font-semibold hover:text-[#4CAF50] transition-colors">
        <ArrowLeft className="w-4 h-4" /> Kembali
      </button>

      {/* Transaction Summary */}
      <div className="neo-card bg-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-baloo text-lg font-bold text-foreground">Invoice Pembayaran</h3>
          <StatusBadge status={status === "loading" ? "pending" : status} />
        </div>
        <div className="space-y-2.5">
          <div className="flex items-center justify-between py-2 border-b border-border/20">
            <span className="font-poppins text-xs font-semibold text-muted-foreground">Nama</span>
            <span className="font-poppins text-sm font-bold text-foreground">{customerInfo.name}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border/20">
            <span className="font-poppins text-xs font-semibold text-muted-foreground">{country === "MY" ? "Telefon" : "WhatsApp"}</span>
            <span className="font-poppins text-sm font-bold text-foreground">{customerInfo.phone}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border/20">
            <span className="font-poppins text-xs font-semibold text-muted-foreground">Nominal</span>
            <span className="font-poppins text-sm font-bold text-foreground">{displayAmount}</span>
          </div>
          {paymentData.useUniqueCode && paymentData.uniqueNominal > 0 && (
            <div className="flex items-center justify-between py-2 border-b border-border/20">
              <span className="font-poppins text-xs font-semibold text-muted-foreground">Kode Unik</span>
              <span className="font-poppins text-sm font-bold text-[#4CAF50]">+{formatCurrency(paymentData.uniqueNominal, country)}</span>
            </div>
          )}
          <div className="flex items-center justify-between py-2 border-b border-border/20">
            <span className="font-poppins text-xs font-semibold text-muted-foreground">Invoice ID</span>
            <div className="flex items-center gap-1.5">
              <span className="font-poppins text-xs font-mono font-semibold text-foreground max-w-[140px] truncate">{paymentData.transactionId}</span>
              <CopyButton text={paymentData.transactionId} />
            </div>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border/20">
            <span className="font-poppins text-xs font-semibold text-muted-foreground">Metode</span>
            <span className="font-poppins text-sm font-bold text-foreground">QRIS V1</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border/20">
            <span className="font-poppins text-xs font-semibold text-muted-foreground">Negara</span>
            <span className="font-poppins text-sm font-bold text-foreground">
              {COUNTRY_CONFIG[country].flag} {COUNTRY_CONFIG[country].label} ({COUNTRY_CONFIG[country].currency})
            </span>
          </div>
        </div>
        <CountdownTimer expiredAt={expiredAt} onExpired={handleTimerExpired} expiryMinutes={parseInt(publicSettings?.qris_expiry_minutes || "") || QRIS_EXPIRY_MINUTES_DEFAULT} />
      </div>

      {/* QRIS SAMPUL — WITH ENHANCEMENTS */}
      {paymentData.qr_string && (
        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2, type: "spring", stiffness: 150 }}
          className="neo-card qr-float qr-glow bg-card p-0 overflow-visible relative"
        >
          {/* Floating decorative elements around QRIS card */}
          <div className="qr-deco" style={{ top: -10, left: -8, animationDelay: "0s" }}>
            <span className="text-lg">✨</span>
          </div>
          <div className="qr-deco" style={{ top: -8, right: -6, animationDelay: "0.8s" }}>
            <span className="text-base">💰</span>
          </div>
          <div className="qr-deco" style={{ bottom: 20, left: -10, animationDelay: "1.5s" }}>
            <span className="text-base">🪙</span>
          </div>
          <div className="qr-deco" style={{ bottom: 30, right: -8, animationDelay: "2.2s" }}>
            <span className="text-lg">📲</span>
          </div>

          <div className="relative">
            {/* Enhanced gradient header */}
            <div className="relative bg-gradient-to-br from-[#FFD93D] via-[#FFD93D] to-[#4CAF50] rounded-t-2xl border-b-[3px] border-border overflow-hidden">
              <div className="absolute inset-0 opacity-15">
                <img src="/upinpay-banner.png" alt="" className="w-full h-full object-cover object-center"
                  onError={(e) => { const t = e.target as HTMLImageElement; t.style.display="none"; }}
                />
              </div>
              {/* Scan Me bubble - enhanced bounce */}
              <div className="scan-me-bubble absolute top-2 left-2 z-20 neo-card-sm bg-primary px-3 py-1.5 shadow-[2px_2px_0px_rgba(0,0,0,0.3)]">
                <span className="font-baloo text-xs font-extrabold text-white">Scan Me! 📱</span>
              </div>
              <div className="animate-speech-bounce absolute top-2 right-2 z-20 neo-card-sm bg-[#4CAF50] px-2 py-0.5 shadow-[2px_2px_0px_rgba(0,0,0,0.3)]" style={{ animationDelay: "0.5s" }}>
                <span className="font-baloo text-[9px] font-bold text-white">Bayar Sini!</span>
              </div>
              <div className="text-center relative z-5 py-3 px-16">
                <motion.div animate={{ y: [0, -3, 0] }} transition={{ duration: 2, repeat: Infinity }}>
                  <h3 className="font-baloo text-base sm:text-lg font-bold text-white">Scan QRIS di Bawah</h3>
                </motion.div>
                <p className="font-poppins text-[10px] font-semibold text-white/70">{COUNTRY_CONFIG[country].flag} {displayAmount}</p>
              </div>
            </div>

            <div className={`transition-all duration-500 ease-in-out ${isQrisOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"} overflow-hidden`}>
              <div ref={qrCanvasRef} className="flex justify-center p-4 bg-card relative">
                {/* Pulsing glow background behind QR code */}
                {isQrisOpen && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="qr-pulse-bg w-56 h-56 rounded-2xl bg-[#4CAF50]/5" />
                  </div>
                )}
                {/* QR Code with reveal animation */}
                <div className={isQrisOpen ? "qr-reveal" : ""} style={{ position: "relative" }}>
                  <QRCodeCanvas value={paymentData.qr_string} size={220} level="H" includeMargin
                    bgColor="#FFFFFF"
                    fgColor="#111111"
                    imageSettings={{
                      src: QRIS_LOGO_URL,
                      height: 56,
                      width: 56,
                      excavate: true,
                    }}
                  />
                </div>
                {/* Hidden QR code for download (NO logo = no cross-origin = no tainted canvas) */}
                <div ref={downloadQrRef} style={{ position: "absolute", left: "-9999px", top: "-9999px" }} aria-hidden="true">
                  <QRCodeCanvas value={paymentData.qr_string} size={220} level="H" includeMargin
                    bgColor="#FFFFFF"
                    fgColor="#111111"
                  />
                </div>
                {/* Scan line overlay */}
                {isQrisOpen && (
                  <div className="qr-scan-line" />
                )}
                {/* Floating particles */}
                {isQrisOpen && qrParticles.map((p) => (
                  <div
                    key={p.id}
                    className="qr-particle"
                    style={{
                      left: p.left,
                      top: p.top,
                      backgroundColor: p.color,
                      "--tx": p.tx,
                      "--ty": p.ty,
                      "--particle-delay": p.delay,
                      animationDelay: p.delay,
                    } as React.CSSProperties}
                  />
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-border/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img src={QRIS_LOGO_URL} alt="QRIS" className="h-6 object-contain"
                  onError={(e) => { const t = e.target as HTMLImageElement; t.style.display="none"; }}
                />
                <span className="font-poppins text-[10px] font-semibold text-foreground">Scan dari e-wallet manapun</span>
              </div>
              <button onClick={handleDownloadQR} className="neo-card-sm px-2 py-1 bg-muted text-foreground text-[10px] font-bold hover:bg-primary/30 transition-colors flex items-center gap-1">
                <Download className="w-3 h-3" /> Download
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Tutorial Cara Bayar QRIS */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
        className="neo-card bg-card p-4"
      >
        <div className="flex items-center gap-2 mb-3">
          <Eye className="w-4 h-4 text-[#F97316]" />
          <span className="font-baloo text-sm font-bold text-foreground">Cara Bayar QRIS</span>
        </div>
        <div className="space-y-2.5">
          <div className="flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-full bg-[#4CAF50] flex items-center justify-center shrink-0 border border-border">
              <span className="font-baloo text-[10px] font-bold text-white">1</span>
            </div>
            <div>
              <p className="font-poppins text-xs font-bold text-foreground">Buka E-Wallet</p>
              <p className="font-poppins text-[10px] font-semibold text-muted-foreground">DANA, OVO, GoPay, ShopeePay, TnG, Boost, dll</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-full bg-[#F97316] flex items-center justify-center shrink-0 border border-border">
              <span className="font-baloo text-[10px] font-bold text-white">2</span>
            </div>
            <div>
              <p className="font-poppins text-xs font-bold text-foreground">Pilih Scan QRIS</p>
              <p className="font-poppins text-[10px] font-semibold text-muted-foreground">Tekan icon Scan/QR di aplikasi e-wallet kamu</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center shrink-0 border border-border">
              <span className="font-baloo text-[10px] font-bold text-primary-foreground">3</span>
            </div>
            <div>
              <p className="font-poppins text-xs font-bold text-foreground">Arahkan ke QR Code</p>
              <p className="font-poppins text-[10px] font-semibold text-muted-foreground">Scan QR di atas menggunakan kamera HP</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-full bg-[#3B82F6] flex items-center justify-center shrink-0 border border-border">
              <span className="font-baloo text-[10px] font-bold text-white">4</span>
            </div>
            <div>
              <p className="font-poppins text-xs font-bold text-foreground">Konfirmasi & Bayar</p>
              <p className="font-poppins text-[10px] font-semibold text-muted-foreground">Pastikan nominal sesuai, lalu tekan Bayar</p>
            </div>
          </div>
        </div>
        <div className="mt-3 p-2.5 rounded-xl bg-[#4CAF50]/10 border border-[#4CAF50]/30">
          <p className="font-poppins text-[10px] text-[#4CAF50] font-semibold flex items-center gap-1">
            <Shield className="w-3 h-3" /> Pembayaran otomatis terdeteksi dalam 3-5 detik
          </p>
        </div>
      </motion.div>

      {/* Status Check + Cancel + Admin Buttons */}
      <div className="flex gap-2">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={handleCheckStatus} disabled={isChecking}
          className="flex-1 neo-btn bg-card text-foreground py-3 font-baloo text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
          {isChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {isChecking ? "Mengecek..." : "Cek Status"}
        </motion.button>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={() => setShowCancelDialog(true)} disabled={isCancelling}
          className="neo-btn bg-destructive text-white px-4 py-3 font-baloo text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-60">
          <X className="w-4 h-4" /> {isCancelling ? "..." : "Batal"}
        </motion.button>
        <motion.a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer"
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          className="neo-btn bg-green-500 text-white px-4 py-3 font-baloo text-sm font-bold flex items-center justify-center gap-1.5 no-underline">
          <MessageCircle className="w-4 h-4" /> Admin
        </motion.a>
      </div>

      {/* Cancel Payment AlertDialog */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent className="neo-card border-3 border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-baloo text-foreground flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              Batalkan Pembayaran?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-poppins text-muted-foreground">
              Pembayaran <span className="font-mono font-semibold text-foreground">{paymentData?.transactionId?.slice(0, 12)}...</span> akan dibatalkan. Tindakan ini tidak bisa diurungkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="neo-card-sm font-baloo font-bold">Tidak</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelPayment}
              className="neo-btn bg-destructive text-white font-baloo font-bold hover:bg-destructive/90">
              Ya, Batalkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.section>
  );
}

/* ============================================================
   SUCCESS PAGE
   ============================================================ */

function SuccessPage() {
  const { paymentData, customerInfo, country } = useUpinPayStore();
  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => { const t = setTimeout(() => setShowConfetti(false), 5000); return () => clearTimeout(t); }, []);

  return (
    <>
      {showConfetti && <Confetti />}
      <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg mx-auto px-4 py-8">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
          className="flex flex-col items-center mb-6">
          <div className="relative">
            <motion.div initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.3, type: "spring" }}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#4CAF50] border-[3px] border-border flex items-center justify-center shadow-[4px_4px_0px_var(--neo-shadow)]"
            >
              <CheckCircle2 className="w-14 h-14 sm:w-16 sm:h-16 text-white" />
            </motion.div>
            <motion.div animate={{ rotate: [0, 360] }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              className="absolute -top-2 -right-2"
            >
              <Sparkles className="w-5 h-5 text-primary" />
            </motion.div>
          </div>

          <motion.h2 initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 }}
            className="font-baloo text-2xl sm:text-3xl font-bold text-[#4CAF50] mt-4 text-center">
            PEMBAYARAN BERHASIL!
          </motion.h2>
          <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.8 }}
            className="font-poppins text-sm font-semibold text-muted-foreground text-center mt-1">Transaksi kamu telah berhasil diproses</motion.p>

          <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1 }}
            className="mt-3 neo-card-sm bg-primary px-4 py-2"
          >
            <p className="font-baloo text-sm font-bold text-primary-foreground">Terima kasih ye!</p>
          </motion.div>
        </motion.div>

        {paymentData && (
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 }}
            className="neo-card bg-card p-5 space-y-3 mb-6">
            <h3 className="font-baloo text-lg font-bold text-foreground border-b-2 border-border/20 pb-2">Detail Transaksi</h3>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between py-1.5">
                <span className="font-poppins text-xs font-semibold text-muted-foreground">Nama</span>
                <span className="font-poppins text-sm font-bold text-foreground">{customerInfo.name}</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="font-poppins text-xs font-semibold text-muted-foreground">WhatsApp</span>
                <span className="font-poppins text-sm font-bold text-foreground">{customerInfo.phone}</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="font-poppins text-xs font-semibold text-muted-foreground">Nominal</span>
                <span className="font-baloo text-lg font-bold text-[#4CAF50]">
                  {paymentData.displayAmount
                    ? formatCurrency(paymentData.displayAmount, country)
                    : formatCurrency(paymentData.totalAmount, country)}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="font-poppins text-xs font-semibold text-muted-foreground">Invoice</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-foreground max-w-[140px] truncate">{paymentData.transactionId}</span>
                  <CopyButton text={paymentData.transactionId} />
                </div>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="font-poppins text-xs font-semibold text-muted-foreground">Negara</span>
                <span className="font-poppins text-sm font-bold text-foreground">
                  {COUNTRY_CONFIG[country].flag} {COUNTRY_CONFIG[country].label}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="font-poppins text-xs font-semibold text-muted-foreground">Metode</span>
                <span className="font-poppins text-sm font-bold text-foreground">QRIS V1</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="font-poppins text-xs font-semibold text-muted-foreground">Status</span>
                <StatusBadge status="paid" />
              </div>
            </div>
          </motion.div>
        )}
        <div className="space-y-3">
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => useUpinPayStore.getState().reset()}
            className="w-full neo-btn bg-gradient-to-r from-[#4CAF50] to-emerald-500 text-white py-3.5 font-baloo text-base font-bold flex items-center justify-center gap-2">
            <QrCode className="w-5 h-5" /> Bayar Lagi
          </motion.button>
          <motion.a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer"
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="w-full neo-btn bg-gradient-to-r from-green-500 to-green-600 text-white py-3.5 font-baloo text-base font-bold flex items-center justify-center gap-2 no-underline">
            <MessageCircle className="w-5 h-5" /> Chat Admin WA
          </motion.a>
        </div>
      </motion.section>
    </>
  );
}

/* ============================================================
   EXPIRED PAGE
   ============================================================ */

function ExpiredPage({ publicSettings }: { publicSettings?: Record<string, string> } = {}) {
  const { paymentData, country } = useUpinPayStore();
  return (
    <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg mx-auto px-4 py-8">
      <div className="flex flex-col items-center mb-6">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15 }}
          className="relative mb-4"
        >
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-red-500 border-[3px] border-border flex items-center justify-center shadow-[4px_4px_0px_var(--neo-shadow)]">
            <XCircle className="w-12 h-12 sm:w-14 sm:h-14 text-white" />
          </div>
        </motion.div>

        <motion.h2 initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
          className="font-baloo text-2xl font-bold text-red-500 text-center"
        >
          PEMBAYARAN EXPIRED
        </motion.h2>
        <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}
          className="font-poppins text-sm font-semibold text-muted-foreground text-center mt-1"
        >
          Waktu pembayaran {parseInt(publicSettings?.qris_expiry_minutes || "") || QRIS_EXPIRY_MINUTES_DEFAULT} menit telah habis
        </motion.p>

        <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }}
          className="mt-3 neo-card-sm bg-red-500/10 px-4 py-2"
        >
          <p className="font-baloo text-sm font-bold text-red-500">Yah... kehabisan waktu</p>
        </motion.div>
      </div>

      {paymentData && (
        <div className="neo-card bg-card p-5 space-y-3 mb-6">
          <div className="flex items-center justify-between py-1.5">
            <span className="font-poppins text-xs font-semibold text-muted-foreground">Invoice</span>
            <span className="font-mono text-xs font-bold text-foreground">{paymentData.transactionId}</span>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="font-poppins text-xs font-semibold text-muted-foreground">Nominal</span>
            <span className="font-poppins text-sm font-bold text-foreground">
              {paymentData.displayAmount
                ? formatCurrency(paymentData.displayAmount, country)
                : formatCurrency(paymentData.totalAmount, country)}
            </span>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="font-poppins text-xs font-semibold text-muted-foreground">Status</span>
            <StatusBadge status="expired" />
          </div>
        </div>
      )}
      <div className="space-y-3">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => useUpinPayStore.getState().reset()}
          className="w-full neo-btn bg-gradient-to-r from-primary to-amber-400 text-primary-foreground py-3.5 font-baloo text-base font-bold flex items-center justify-center gap-2">
          <RefreshCw className="w-5 h-5" /> Coba Lagi
        </motion.button>
        <motion.a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer"
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          className="w-full neo-btn bg-gradient-to-r from-green-500 to-green-600 text-white py-3.5 font-baloo text-base font-bold flex items-center justify-center gap-2 no-underline">
          <MessageCircle className="w-5 h-5" /> Chat Admin
        </motion.a>
      </div>
    </motion.section>
  );
}

/* ============================================================
   ERROR BANNER
   ============================================================ */

function ErrorBanner() {
  const { error, setError } = useUpinPayStore();
  if (!error) return null;
  return (
    <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      className="mx-4 mb-4 neo-card-sm bg-red-500/10 border-destructive p-3 flex items-center gap-2">
      <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
      <p className="font-poppins text-xs font-semibold text-red-500 flex-1">{error}</p>
      <button onClick={() => setError(null)} className="text-destructive hover:text-red-700 shrink-0"><XCircle className="w-4 h-4" /></button>
    </motion.div>
  );
}

/* ============================================================
   RUNNING UPIN & IPIN — CSS Animated Characters
   ============================================================ */

function RunningUpinIpin() {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-45 pointer-events-none overflow-hidden" style={{ zIndex: 45 }}>
      {/* Upin */}
      <div className="running-character">
        <div className="runner-body">
          <div className="runner-head runner-head-upin">
            <div className="runner-hair-upin" />
            <div className="runner-eye runner-eye-left" />
            <div className="runner-eye runner-eye-right" />
            <div className="runner-mouth" />
          </div>
          <div className="runner-arms">
            <div className="runner-arm runner-arm-left" style={{ background: "#FFD93D" }} />
            <div className="runner-arm runner-arm-right" style={{ background: "#FFD93D" }} />
          </div>
          <div className="runner-torso runner-torso-upin" />
          <div className="runner-legs">
            <div className="runner-leg runner-leg-left" />
            <div className="runner-leg runner-leg-right" />
          </div>
          <div className="runner-shadow" />
          <div className="runner-dust" />
          <div className="runner-dust runner-dust-2" />
          <div className="runner-dust runner-dust-3" />
        </div>
      </div>
      {/* Ipin */}
      <div className="running-character running-character-ipin">
        <div className="runner-body">
          <div className="runner-head runner-head-ipin">
            <div className="runner-hair-ipin runner-hair-ipin-left" />
            <div className="runner-hair-ipin runner-hair-ipin-right" />
            <div className="runner-eye runner-eye-left" />
            <div className="runner-eye runner-eye-right" />
            <div className="runner-mouth" />
          </div>
          <div className="runner-arms">
            <div className="runner-arm runner-arm-left" style={{ background: "#4CAF50" }} />
            <div className="runner-arm runner-arm-right" style={{ background: "#4CAF50" }} />
          </div>
          <div className="runner-torso runner-torso-ipin" />
          <div className="runner-legs">
            <div className="runner-leg runner-leg-left" />
            <div className="runner-leg runner-leg-right" />
          </div>
          <div className="runner-shadow" />
          <div className="runner-dust" />
          <div className="runner-dust runner-dust-2" />
          <div className="runner-dust runner-dust-3" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MUSIC PLAYER — Floating Background Music
   ============================================================ */

function MusicPlayer({ musicUrl, musicEnabled, musicAutoplay }: { musicUrl?: string; musicEnabled?: boolean; musicAutoplay?: boolean }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [muted, setMuted] = useState(false);
  const [userInteracted, setUserInteracted] = useState(false);

  // Initialize audio when URL changes
  useEffect(() => {
    if (!musicUrl || !musicEnabled) return;

    const audio = new Audio(musicUrl);
    audio.loop = false;
    audio.volume = muted ? 0 : volume;
    audioRef.current = audio;

    // Autoplay attempt
    if (musicAutoplay && !userInteracted) {
      audio.play().then(() => setIsPlaying(true)).catch(() => {
        // Autoplay blocked by browser, will need user interaction
        setIsPlaying(false);
      });
    }

    // When audio ends, stop playing (no loop)
    audio.onended = () => setIsPlaying(false);

    return () => {
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, [musicUrl, musicEnabled]);

  // Update volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    setUserInteracted(true);
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const toggleMute = () => {
    setMuted(!muted);
  };

  // Don't render if no music URL or music is disabled
  if (!musicUrl || !musicEnabled) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-3 right-3 z-30"
    >
      <div className="neo-card bg-card px-3 py-2 flex items-center gap-2" style={{ background: "var(--neo-bg)" }}>
        <button
          onClick={togglePlay}
          className="w-8 h-8 rounded-lg border-2 border-border bg-primary flex items-center justify-center shadow-[2px_2px_0px_var(--neo-shadow)] hover:bg-primary/80 transition-colors"
          aria-label={isPlaying ? "Pause music" : "Play music"}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5 text-primary-foreground" /> : <Play className="w-3.5 h-3.5 text-primary-foreground" />}
        </button>
        <img src={LOGO_URL} alt="♪" className="w-5 h-5 rounded object-contain animate-pulse"
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleMute}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label={muted ? "Unmute" : "Mute"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={muted ? 0 : volume}
            onChange={(e) => { setVolume(parseFloat(e.target.value)); setMuted(false); }}
            className="w-16 h-1.5 accent-primary cursor-pointer"
            aria-label="Volume"
          />
        </div>
      </div>
    </motion.div>
  );
}

/* ============================================================
   MAIN PAGE
   ============================================================ */

export default function UpinPayPage() {
  const { view } = useUpinPayStore();
  const { theme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [showLoading, setShowLoading] = useState(true);
  const [publicSettings, setPublicSettings] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);

  // Wait for Zustand persist to hydrate from localStorage
  useEffect(() => {
    const unsub = useUpinPayStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
    // If already hydrated, use microtask to avoid synchronous setState in effect
    if (useUpinPayStore.persist.hasHydrated()) {
      queueMicrotask(() => setHydrated(true));
    }
    return unsub;
  }, []);

  // Fetch public settings (slogan, music, etc.)
  useEffect(() => {
    const fetchPublicSettings = async () => {
      try {
        const res = await fetch("/api/settings/public");
        const data = await res.json();
        if (data.success && data.settings) {
          setPublicSettings(data.settings);
        }
      } catch {
        // Silently fail - public settings are optional
      }
    };
    fetchPublicSettings();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setShowLoading(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = useCallback(() => {
    setShowLoading(false);
  }, []);

  const isDark = mounted && theme === "dark";
  const isRain = mounted && theme === "rain";
  const isHalloween = mounted && theme === "halloween";

  return (
    <div className="min-h-screen flex flex-col bg-background transition-colors duration-300" suppressHydrationWarning>
      {/* Night sky (dark mode only) */}
      {isDark && <NightSky />}

      {/* Rain sky (rain mode only) */}
      {isRain && <RainAnimation />}

      {/* Halloween sky (halloween mode only) */}
      {isHalloween && <HalloweenAnimation />}

      {/* Running characters (light) / Sleeping (dark) / Umbrella (rain) / Scared (halloween) */}
      {!isDark && !isRain && !isHalloween ? <RunningUpinIpin /> :
        isDark ? <SleepingUpinIpin /> :
        isRain ? <UmbrellaUpinIpin /> :
        isHalloween ? <ScaredUpinIpin /> :
        null}

      {/* Loading Screen */}
      <AnimatePresence>
        {showLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center cursor-pointer overflow-hidden"
            onClick={handleDismiss}
            onTouchStart={handleDismiss}
          >
            <div className="absolute bottom-0 left-0 right-0 h-24 bg-primary/20 border-t-[3px] border-border">
              <div className="absolute top-1/2 left-0 right-0 flex justify-around">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="w-8 h-1 bg-foreground/10 rounded-full" />
                ))}
              </div>
            </div>

            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: -30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 180 }}
              className="flex flex-col items-center mb-8 relative z-10"
            >
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl border-[3px] border-border bg-primary overflow-hidden shadow-[4px_4px_0px_var(--neo-shadow)] flex items-center justify-center mb-3"
              >
                <img src={LOGO_URL} alt="UpinPay" className="w-12 h-12 sm:w-20 sm:h-20 object-contain"
                  onError={(e) => { const t = e.target as HTMLImageElement; t.style.display="none"; if(t.parentElement) t.parentElement.innerHTML='<span class="font-baloo text-3xl font-bold text-primary-foreground">U</span>'; }}
                />
              </motion.div>
              <h1 className="font-baloo text-2xl sm:text-3xl font-bold text-foreground">UpinPay</h1>
              <p className="font-poppins text-[10px] sm:text-xs font-semibold text-muted-foreground mt-0.5">QRIS Payment Gateway</p>
            </motion.div>

            <div className="relative z-10 flex items-end gap-6 mb-4">
              <div className="loading-runner-upin">
                <div className="runner-body">
                  <div className="runner-head runner-head-upin">
                    <div className="runner-hair-upin" />
                    <div className="runner-eye runner-eye-left" />
                    <div className="runner-eye runner-eye-right" />
                    <div className="runner-mouth" />
                  </div>
                  <div className="runner-arms">
                    <div className="runner-arm runner-arm-left" style={{ background: "#FFD93D" }} />
                    <div className="runner-arm runner-arm-right" style={{ background: "#FFD93D" }} />
                  </div>
                  <div className="runner-torso runner-torso-upin" />
                  <div className="runner-legs">
                    <div className="runner-leg runner-leg-left" />
                    <div className="runner-leg runner-leg-right" />
                  </div>
                  <div className="runner-shadow" />
                </div>
              </div>
              <div className="loading-runner-ipin">
                <div className="runner-body">
                  <div className="runner-head runner-head-ipin">
                    <div className="runner-hair-ipin runner-hair-ipin-left" />
                    <div className="runner-hair-ipin runner-hair-ipin-right" />
                    <div className="runner-eye runner-eye-left" />
                    <div className="runner-eye runner-eye-right" />
                    <div className="runner-mouth" />
                  </div>
                  <div className="runner-arms">
                    <div className="runner-arm runner-arm-left" style={{ background: "#4CAF50" }} />
                    <div className="runner-arm runner-arm-right" style={{ background: "#4CAF50" }} />
                  </div>
                  <div className="runner-torso runner-torso-ipin" />
                  <div className="runner-legs">
                    <div className="runner-leg runner-leg-left" />
                    <div className="runner-leg runner-leg-right" />
                  </div>
                  <div className="runner-shadow" />
                </div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="relative z-10 flex flex-col items-center gap-2"
            >
              <div className="flex items-center gap-1.5">
                <span className="font-baloo text-sm font-bold text-foreground">Memuat</span>
                <span className="loading-dots font-baloo text-sm font-bold text-[#4CAF50]">...</span>
              </div>
              <div className="w-32 h-1.5 bg-foreground/10 rounded-full border border-border/20 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-[#4CAF50]"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 2.8, ease: "easeInOut" }}
                />
              </div>
              <motion.p
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="font-poppins text-[10px] font-semibold text-muted-foreground mt-1"
              >
                Ketuk untuk melewati
              </motion.p>
            </motion.div>

            <div className="absolute top-[15%] left-[10%] w-3 h-3 rounded-full bg-primary border border-border animate-float" />
            <div className="absolute top-[25%] right-[15%] w-2 h-2 rounded-full bg-[#4CAF50] border border-border animate-float" style={{ animationDelay: "0.5s" }} />
            <div className="absolute top-[60%] left-[20%] w-2.5 h-2.5 rounded-full bg-[#3B82F6] border border-border animate-float" style={{ animationDelay: "1s" }} />
            <div className="absolute top-[40%] right-[8%] w-3 h-3 rounded-full bg-[#F97316] border border-border animate-float" style={{ animationDelay: "1.5s" }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content - above all background animations */}
      <div className="relative z-10 flex flex-col flex-1">
        <Header />
        {(view === "form" || view === "check") && <Hero slogan={publicSettings.slogan} sloganEnabled={publicSettings.slogan_enabled === "true"} bannerUrls={[publicSettings.banner_1_url, publicSettings.banner_2_url, publicSettings.banner_3_url].filter(Boolean)} bannerEnabled={publicSettings.banner_enabled === "true"} bannerInterval={parseInt(publicSettings.banner_interval || "4")} />}
        <ErrorBanner />
        <main className="flex-1">
          <AnimatePresence mode="wait">
            {view === "form" && (
              <motion.div key="form" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.3 }}>
                <PaymentForm publicSettings={publicSettings} />
              </motion.div>
            )}
            {view === "check" && (
              <motion.div key="check" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.3 }}>
                <CheckTransactionPage />
              </motion.div>
            )}
            {view === "payment" && (
              <motion.div key="payment" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.3 }}>
                <PaymentDetail publicSettings={publicSettings} />
              </motion.div>
            )}
            {view === "success" && (
              <motion.div key="success" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }}>
                <SuccessPage />
              </motion.div>
            )}
            {view === "expired" && (
              <motion.div key="expired" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }}>
                <ExpiredPage publicSettings={publicSettings} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
        {/* Background Music Player */}
        <MusicPlayer
          musicUrl={publicSettings.music_url}
          musicEnabled={publicSettings.music_enabled === "true"}
          musicAutoplay={publicSettings.music_autoplay === "true"}
        />

        {/* Footer */}
        <footer className="mt-auto py-3 text-center">
          <p className="font-baloo text-[10px] text-muted-foreground">Powered by UpinPay</p>
        </footer>
      </div>
    </div>
  );
}
