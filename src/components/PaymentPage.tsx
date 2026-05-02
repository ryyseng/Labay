'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useAppStore } from './store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Copy, Check, RefreshCw, QrCode, ChevronLeft, Clock, ShieldCheck, Mail, Key, FileText, AlertCircle, Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useToast } from '@/hooks/use-toast'

export default function PaymentPage() {
  const { paymentData, setPage } = useAppStore()
  const [status, setStatus] = useState<string>(paymentData?.status || 'PENDING')
  const [account, setAccount] = useState<{ email: string; password: string; keterangan: string | null } | null>(null)
  const [checking, setChecking] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(900) // 15 minutes
  const { toast } = useToast()
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const formatPrice = (price: number) => {
    return `Rp ${price.toLocaleString('id-ID')}`
  }

  const checkStatus = useCallback(async () => {
    if (!paymentData?.invoice || status === 'SUCCESS') return
    setChecking(true)
    try {
      const res = await fetch('/api/transaction/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoice: paymentData.invoice }),
      })
      const data = await res.json()

      if (!res.ok) {
        console.error('[PaymentPage] Check status error:', data)
        return
      }

      console.log('[PaymentPage] Check status response:', data)

      // API returns FLAT object, NOT nested under "transaction"
      // Response: { invoice, status, amount, qrUrl, product, account, ... }
      if (data.status) {
        setStatus(data.status)
        if (data.status === 'SUCCESS' && data.account) {
          setAccount(data.account)
        }
      }
    } catch (err) {
      console.error('[PaymentPage] Check status failed:', err)
    } finally {
      setChecking(false)
    }
  }, [paymentData?.invoice, status])

  // Auto-poll every 5 seconds
  useEffect(() => {
    if (status === 'SUCCESS') return
    pollingRef.current = setInterval(checkStatus, 5000)
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current)
    }
  }, [checkStatus, status])

  // Countdown timer
  useEffect(() => {
    if (status === 'SUCCESS' || countdown <= 0) return
    const timer = setInterval(() => setCountdown(prev => prev - 1), 1000)
    return () => clearInterval(timer)
  }, [status, countdown])

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    toast({ title: 'Disalin!', description: `${field} berhasil disalin` })
    setTimeout(() => setCopiedField(null), 2000)
  }

  const copyInvoice = () => {
    if (paymentData?.invoice) {
      copyToClipboard(paymentData.invoice, 'Invoice')
    }
  }

  if (!paymentData) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <p className="text-muted-foreground">Tidak ada data pembayaran</p>
        <Button onClick={() => setPage('home')} variant="outline" className="mt-4 gap-2">
          <ChevronLeft className="h-4 w-4" />
          Kembali ke Beranda
        </Button>
      </div>
    )
  }

  // Success State - Account Delivered
  if (status === 'SUCCESS' && account) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-lg">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        >
          <Card className="border-emerald-200 dark:border-emerald-800 shadow-lg">
            <CardHeader className="text-center pb-2">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 400 }}
                className="mx-auto w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center mb-2"
              >
                <ShieldCheck className="h-8 w-8 text-emerald-600" />
              </motion.div>
              <CardTitle className="text-xl text-emerald-700 dark:text-emerald-400">Pembayaran Berhasil!</CardTitle>
              <p className="text-sm text-muted-foreground">Akun Anda sudah siap digunakan</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Mail className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="text-sm font-mono truncate">{account.email}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(account.email, 'Email')}
                    className="shrink-0 h-7 w-7 p-0"
                  >
                    {copiedField === 'Email' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Key className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="text-sm font-mono truncate">{account.password}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(account.password, 'Password')}
                    className="shrink-0 h-7 w-7 p-0"
                  >
                    {copiedField === 'Password' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
                {account.keterangan && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <FileText className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span className="text-sm truncate">{account.keterangan}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(account.keterangan!, 'Keterangan')}
                      className="shrink-0 h-7 w-7 p-0"
                    >
                      {copiedField === 'Keterangan' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                )}
              </div>

              <Button
                onClick={() => setPage('home')}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Kembali Belanja
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  // Pending State - QRIS Payment
  return (
    <div className="container mx-auto px-4 py-6 max-w-lg">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="shadow-lg">
          <CardHeader className="text-center pb-2">
            <QrCode className="h-8 w-8 mx-auto text-emerald-600 mb-2" />
            <CardTitle className="text-lg">Pembayaran QRIS</CardTitle>
            <p className="text-sm text-muted-foreground">Scan QR code untuk membayar</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Countdown */}
            <div className="text-center">
              <div className={`inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-full ${
                countdown < 300 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
              }`}>
                <Clock className="h-3.5 w-3.5" />
                Batas waktu: {formatCountdown(countdown)}
              </div>
            </div>

            {/* Invoice */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Invoice</p>
                <p className="font-mono font-semibold text-sm">{paymentData.invoice}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={copyInvoice} className="h-7 gap-1 text-xs">
                {copiedField === 'Invoice' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                Salin
              </Button>
            </div>

            {/* QR Code - MUST display dynamically */}
            <div className="flex justify-center p-4">
              {paymentData.qrUrl ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="bg-white p-3 rounded-xl shadow-sm"
                >
                  <img
                    src={paymentData.qrUrl}
                    alt="QRIS Payment Code"
                    width={220}
                    height={220}
                    className="rounded"
                    onError={(e) => {
                      console.error('[PaymentPage] QR image failed to load:', paymentData.qrUrl)
                      const target = e.target as HTMLImageElement
                      target.style.display = 'none'
                      target.parentElement!.innerHTML = `
                        <div class="w-[220px] h-[220px] flex items-center justify-center text-red-500 text-sm text-center p-4">
                          <div>
                            <p class="font-semibold">Gagal memuat QR Code</p>
                            <p class="text-xs mt-1 text-red-400">Cek koneksi internet atau refresh halaman</p>
                          </div>
                        </div>
                      `
                    }}
                  />
                </motion.div>
              ) : (
                <div className="w-[220px] h-[220px] rounded-xl border-2 border-dashed border-amber-300 dark:border-amber-700 flex items-center justify-center bg-amber-50/50 dark:bg-amber-950/20">
                  <div className="text-center p-4">
                    <AlertCircle className="h-10 w-10 mx-auto text-amber-500 mb-2" />
                    <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">QR Code Belum Tersedia</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Pastikan API Key Pakasir sudah dikonfigurasi di Admin Panel
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Amount */}
            <div className="text-center p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <p className="text-xs text-muted-foreground mb-1">Total Pembayaran</p>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                {formatPrice(paymentData.amount)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{paymentData.productName}</p>
            </div>

            <Separator />

            {/* Status */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Status:</span>
                <Badge variant="outline" className={`${
                  status === 'PENDING'
                    ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800'
                    : status === 'SUCCESS'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800'
                    : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800'
                }`}>
                  {status === 'PENDING' ? 'Menunggu Pembayaran' : status === 'SUCCESS' ? 'Berhasil' : status}
                </Badge>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={checkStatus}
                disabled={checking}
                className="gap-1.5 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                Cek Status
              </Button>
            </div>

            {/* Auto-refresh indicator */}
            <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Cek status otomatis setiap 5 detik</span>
            </div>

            {/* Instructions */}
            <div className="text-xs text-muted-foreground space-y-1 p-3 rounded-lg bg-muted/30">
              <p className="font-semibold">Cara Pembayaran:</p>
              <ol className="list-decimal ml-4 space-y-0.5">
                <li>Buka aplikasi e-wallet atau mobile banking</li>
                <li>Scan QR code di atas</li>
                <li>Pastikan nominal sesuai</li>
                <li>Konfirmasi pembayaran</li>
                <li>Status akan otomatis terupdate</li>
              </ol>
            </div>

            <Button
              variant="ghost"
              onClick={() => setPage('home')}
              className="w-full gap-2"
            >
              <ChevronLeft className="h-4 w-4" />
              Kembali ke Beranda
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
