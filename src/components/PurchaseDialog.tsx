'use client'

import { useState } from 'react'
import { useAppStore } from './store'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, ShoppingCart, AlertCircle } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export default function PurchaseDialog() {
  const { purchaseDialogOpen, setPurchaseDialogOpen, selectedProduct, setPaymentData, setPage } = useAppStore()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const formatPrice = (price: number) => {
    return `Rp ${price.toLocaleString('id-ID')}`
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProduct) return
    if (!name.trim() || !phone.trim()) {
      toast({ title: 'Error', description: 'Nama dan No WhatsApp wajib diisi', variant: 'destructive' })
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/transaction/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProduct.id,
          customerName: name.trim(),
          customerPhone: phone.trim(),
        }),
      })

      const data = await res.json()

      console.log('[PurchaseDialog] Transaction create response:', data)

      if (!res.ok) {
        // Handle QRIS not generated specifically
        if (data.code === 'QRIS_NOT_GENERATED') {
          throw new Error('QR Code gagal dibuat. Pastikan Project Slug & API Key Pakasir sudah dikonfigurasi di Admin Panel → Settings.')
        }
        throw new Error(data.error || 'Gagal membuat transaksi')
      }

      // Double-check: qr_url MUST exist in response
      if (!data.qrUrl && !data.qr_url) {
        throw new Error('QRIS not generated. Server did not return payment QR code.')
      }

      // CRITICAL: Capture qr_url from API response (check both naming conventions)
      const qrUrl = data.qrUrl || data.qr_url || data.qrUrl || ''

      console.log('[PurchaseDialog] Extracted QR URL:', qrUrl)

      setPaymentData({
        invoice: data.invoice,
        qrUrl: qrUrl,
        amount: data.amount,
        productName: data.productName || selectedProduct.name,
        status: data.status || 'PENDING',
      })

      setPurchaseDialogOpen(false)
      setName('')
      setPhone('')
      setPage('payment')

      // QR URL is guaranteed at this point (validated above)
      toast({ title: 'Berhasil!', description: 'QRIS pembayaran sudah siap, silakan scan' })
    } catch (error: any) {
      toast({
        title: 'Gagal',
        description: error.message || 'Terjadi kesalahan',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!loading) {
      setPurchaseDialogOpen(open)
    }
  }

  if (!selectedProduct) return null

  return (
    <Dialog open={purchaseDialogOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-emerald-600" />
            Beli {selectedProduct.name}
          </DialogTitle>
          <DialogDescription>
            Isi data diri Anda untuk melanjutkan pembelian
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Product summary */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border">
            {selectedProduct.image ? (
              <img src={selectedProduct.image} alt={selectedProduct.name} className="w-12 h-12 object-contain" />
            ) : (
              <div className="w-12 h-12 rounded bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center">
                <span className="font-bold text-emerald-600">{selectedProduct.name[0]}</span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{selectedProduct.name}</p>
              <p className="text-lg font-bold text-emerald-600">{formatPrice(selectedProduct.price)}</p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="customer-name" className="text-sm">Nama Lengkap</Label>
              <Input
                id="customer-name"
                placeholder="Masukkan nama Anda"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="customer-phone" className="text-sm">No. WhatsApp</Label>
              <Input
                id="customer-phone"
                placeholder="08xxxxxxxxxx"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                required
                disabled={loading}
                type="tel"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  Bayar Sekarang
                </>
              )}
            </Button>
          </form>

          <div className="flex items-start gap-2 text-xs text-muted-foreground p-2 rounded-lg bg-muted/30">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Pembayaran melalui QRIS. Setelah klik Bayar, QR Code akan otomatis muncul di halaman berikutnya.</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
