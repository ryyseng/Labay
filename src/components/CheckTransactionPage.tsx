'use client'

import { useState } from 'react'
import { useAppStore } from './store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Search, Copy, Check, QrCode, ChevronLeft, Mail, Key, FileText, AlertCircle, Loader2, Clock } from 'lucide-react'
import { motion } from 'framer-motion'
import { useToast } from '@/hooks/use-toast'

interface TransactionResult {
  invoice: string
  customerName: string
  customerPhone: string
  amount: number
  status: string
  qrUrl: string | null
  createdAt: string
  deliveredAt: string | null
  product: { id: string; name: string; slug: string; image: string | null }
  account: { id: string; email: string; password: string; keterangan: string | null; delivered: boolean } | null
}

export default function CheckTransactionPage() {
  const { setPage } = useAppStore()
  const [invoice, setInvoice] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<TransactionResult | null>(null)
  const [error, setError] = useState('')
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const { toast } = useToast()

  const formatPrice = (price: number) => {
    return `Rp ${price.toLocaleString('id-ID')}`
  }

  const handleCheck = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!invoice.trim()) {
      toast({ title: 'Error', description: 'Masukkan nomor invoice', variant: 'destructive' })
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const res = await fetch('/api/transaction/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoice: invoice.trim() }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Transaksi tidak ditemukan')
        return
      }

      setResult(data)
    } catch {
      setError('Gagal mengecek transaksi. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    toast({ title: 'Disalin!', description: `${field} berhasil disalin` })
    setTimeout(() => setCopiedField(null), 2000)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return <Badge className="bg-emerald-500 text-white">Berhasil</Badge>
      case 'PENDING':
        return <Badge className="bg-amber-500 text-white">Menunggu</Badge>
      case 'FAILED':
        return <Badge className="bg-red-500 text-white">Gagal</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const account = result?.account

  return (
    <div className="container mx-auto px-4 py-8 max-w-lg">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Header */}
        <div className="text-center mb-6">
          <Search className="h-10 w-10 mx-auto text-emerald-600 mb-2" />
          <h1 className="text-xl font-bold">Cek Transaksi</h1>
          <p className="text-sm text-muted-foreground">Masukkan nomor invoice untuk cek status</p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleCheck} className="flex gap-2 mb-6">
          <Input
            placeholder="Masukkan nomor invoice (INV-...)"
            value={invoice}
            onChange={e => setInvoice(e.target.value)}
            className="flex-1"
            disabled={loading}
          />
          <Button
            type="submit"
            disabled={loading}
            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Cek
          </Button>
        </form>

        {/* Error State */}
        {error && (
          <Card className="border-red-200 dark:border-red-800 mb-4">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">Tidak Ditemukan</p>
                <p className="text-xs text-muted-foreground">{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Result */}
        {result && (
          <Card className="shadow-lg">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Detail Transaksi</CardTitle>
                {getStatusBadge(result.status)}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Invoice</span>
                  <span className="font-mono font-semibold">{result.invoice}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Produk</span>
                  <span className="font-semibold">{result.product?.name || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nama</span>
                  <span>{result.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Telepon</span>
                  <span>{result.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Jumlah</span>
                  <span className="font-bold text-emerald-600">{formatPrice(result.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tanggal</span>
                  <span>{new Date(result.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>

              <Separator />

              {/* Success: Show Account */}
              {result.status === 'SUCCESS' && account && (
                <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 space-y-3">
                  <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    Akun Anda
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between bg-white dark:bg-background p-2 rounded border">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Mail className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="text-sm font-mono truncate">{account.email}</span>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => copyToClipboard(account.email, 'Email')} className="shrink-0 h-7 w-7 p-0">
                        {copiedField === 'Email' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                    <div className="flex items-center justify-between bg-white dark:bg-background p-2 rounded border">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Key className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="text-sm font-mono truncate">{account.password}</span>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => copyToClipboard(account.password, 'Password')} className="shrink-0 h-7 w-7 p-0">
                        {copiedField === 'Password' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                    {account.keterangan && (
                      <div className="flex items-center justify-between bg-white dark:bg-background p-2 rounded border">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <FileText className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span className="text-sm truncate">{account.keterangan}</span>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => copyToClipboard(account.keterangan!, 'Keterangan')} className="shrink-0 h-7 w-7 p-0">
                          {copiedField === 'Keterangan' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Pending: Show QR Code */}
              {result.status === 'PENDING' && result.qrUrl && (
                <div className="text-center p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30">
                  <p className="text-sm font-semibold text-amber-700 dark:text-amber-400 mb-3">
                    Menunggu Pembayaran
                  </p>
                  <div className="inline-block bg-white p-3 rounded-xl">
                      <img src={result.qrUrl} alt="QRIS Code" width={200} height={200} className="rounded" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-3">
                    Scan QR code untuk menyelesaikan pembayaran
                  </p>
                </div>
              )}

              {/* Pending but no QR */}
              {result.status === 'PENDING' && !result.qrUrl && (
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-center">
                  <Clock className="h-8 w-8 mx-auto text-amber-500 mb-2" />
                  <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                    Menunggu Pembayaran
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    QR Code belum tersedia. Hubungi admin untuk informasi pembayaran.
                  </p>
                </div>
              )}

              {/* Failed */}
              {result.status === 'FAILED' && (
                <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/30 text-center">
                  <AlertCircle className="h-8 w-8 mx-auto text-red-500 mb-2" />
                  <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                    Transaksi Gagal
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Pembayaran tidak berhasil. Silakan coba lagi.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Button
          variant="ghost"
          onClick={() => setPage('home')}
          className="w-full mt-6 gap-2"
        >
          <ChevronLeft className="h-4 w-4" />
          Kembali ke Beranda
        </Button>
      </motion.div>
    </div>
  )
}
