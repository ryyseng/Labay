'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAppStore } from './store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  BarChart3, Package, Tags, Users, Image, Settings, LogOut, Plus, Edit, Trash2,
  Search, RefreshCw, Loader2, ShoppingCart, Box, AlertCircle, ChevronLeft, ChevronRight,
  Shield
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

// Admin Login Component
function AdminLogin({ onLogin }: { onLogin: (token: string) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username || !password) return
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Login gagal')
        return
      }

      onLogin(data.token)
      toast({ title: 'Login berhasil!', description: `Selamat datang, ${data.username}` })
    } catch {
      setError('Gagal terhubung ke server')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-sm">
      <Card className="shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center mb-2">
            <Users className="h-6 w-6 text-emerald-600" />
          </div>
          <CardTitle className="text-lg">Admin Login</CardTitle>
          <p className="text-sm text-muted-foreground">Masuk ke panel admin</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && (
              <div className="p-2 rounded bg-red-50 dark:bg-red-950/30 text-red-600 text-sm flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input id="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="admin" required disabled={loading} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••" required disabled={loading} />
            </div>
            <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Masuk
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

// Dashboard Tab
function DashboardTab({ token }: { token: string }) {
  const [stats, setStats] = useState({ products: 0, transactions: 0, pending: 0, revenue: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` }

        const [prodRes, txRes] = await Promise.all([
          fetch('/api/admin/products', { headers }),
          fetch('/api/admin/transactions', { headers }),
        ])

        const prodData = await prodRes.json()
        const txData = await txRes.json()

        // products returns flat array, transactions returns { transactions, pagination }
        const products = Array.isArray(prodData) ? prodData : (prodData.products || [])
        const transactions = txData.transactions || (Array.isArray(txData) ? txData : [])
        const pending = transactions.filter((t: any) => t.status === 'PENDING').length
        const revenue = transactions.filter((t: any) => t.status === 'SUCCESS').reduce((acc: number, t: any) => acc + t.amount, 0)

        setStats({
          products: products.length,
          transactions: transactions.length,
          pending,
          revenue,
        })
      } catch {
        // silently fail
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [token])

  const formatPrice = (price: number) => `Rp ${price.toLocaleString('id-ID')}`

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <Card className="border-emerald-200 dark:border-emerald-800">
        <CardContent className="p-4 text-center">
          <Package className="h-6 w-6 mx-auto text-emerald-600 mb-1" />
          <p className="text-2xl font-bold">{stats.products}</p>
          <p className="text-xs text-muted-foreground">Total Produk</p>
        </CardContent>
      </Card>
      <Card className="border-blue-200 dark:border-blue-800">
        <CardContent className="p-4 text-center">
          <ShoppingCart className="h-6 w-6 mx-auto text-blue-600 mb-1" />
          <p className="text-2xl font-bold">{stats.transactions}</p>
          <p className="text-xs text-muted-foreground">Total Transaksi</p>
        </CardContent>
      </Card>
      <Card className="border-amber-200 dark:border-amber-800">
        <CardContent className="p-4 text-center">
          <RefreshCw className="h-6 w-6 mx-auto text-amber-600 mb-1" />
          <p className="text-2xl font-bold">{stats.pending}</p>
          <p className="text-xs text-muted-foreground">Menunggu</p>
        </CardContent>
      </Card>
      <Card className="border-purple-200 dark:border-purple-800">
        <CardContent className="p-4 text-center">
          <BarChart3 className="h-6 w-6 mx-auto text-purple-600 mb-1" />
          <p className="text-lg font-bold">{formatPrice(stats.revenue)}</p>
          <p className="text-xs text-muted-foreground">Pendapatan</p>
        </CardContent>
      </Card>
    </div>
  )
}

// Categories Tab
function CategoriesTab({ token }: { token: string }) {
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editItem, setEditItem] = useState<any | null>(null)
  const [form, setForm] = useState({ name: '', slug: '', image: '', order: '0' })
  const { toast } = useToast()

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/categories', { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setCategories(Array.isArray(data) ? data : (data.categories || []))
    } catch {
      // fail silently
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { fetchCategories() }, [fetchCategories])

  const handleSave = async () => {
    try {
      const url = editItem ? `/api/admin/categories/${editItem.id}` : '/api/admin/categories'
      const method = editItem ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: form.name, slug: form.slug || form.name.toLowerCase().replace(/\s+/g, '-'), image: form.image, order: parseInt(form.order) }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast({ title: 'Berhasil!', description: editItem ? 'Kategori diperbarui' : 'Kategori ditambahkan' })
      setDialogOpen(false)
      fetchCategories()
    } catch {
      toast({ title: 'Gagal', description: 'Tidak dapat menyimpan', variant: 'destructive' })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus kategori ini?')) return
    try {
      await fetch(`/api/admin/categories/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      toast({ title: 'Dihapus', description: 'Kategori berhasil dihapus' })
      fetchCategories()
    } catch {
      toast({ title: 'Gagal', description: 'Tidak dapat menghapus', variant: 'destructive' })
    }
  }

  const openAdd = () => {
    setEditItem(null)
    setForm({ name: '', slug: '', image: '', order: '0' })
    setDialogOpen(true)
  }

  const openEdit = (cat: any) => {
    setEditItem(cat)
    setForm({ name: cat.name, slug: cat.slug, image: cat.image || '', order: String(cat.order) })
    setDialogOpen(true)
  }

  if (loading) return <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Kategori</h3>
        <Button size="sm" onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1">
          <Plus className="h-3.5 w-3.5" /> Tambah
        </Button>
      </div>
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Nama</TableHead>
              <TableHead className="text-xs">Slug</TableHead>
              <TableHead className="text-xs">Urutan</TableHead>
              <TableHead className="text-xs w-20">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">Belum ada kategori</TableCell></TableRow>
            ) : categories.map(cat => (
              <TableRow key={cat.id}>
                <TableCell className="text-sm font-medium">{cat.name}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{cat.slug}</TableCell>
                <TableCell className="text-sm">{cat.order}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(cat)} className="h-7 w-7 p-0"><Edit className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(cat.id)} className="h-7 w-7 p-0 text-red-600"><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editItem ? 'Edit Kategori' : 'Tambah Kategori'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nama</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Nama kategori" />
            </div>
            <div className="space-y-1.5">
              <Label>Slug</Label>
              <Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="nama-kategori" />
            </div>
            <div className="space-y-1.5">
              <Label>Image URL</Label>
              <Input value={form.image} onChange={e => setForm(f => ({ ...f, image: e.target.value }))} placeholder="/categories/image.png" />
            </div>
            <div className="space-y-1.5">
              <Label>Urutan</Label>
              <Input type="number" value={form.order} onChange={e => setForm(f => ({ ...f, order: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
            <Button onClick={handleSave} className="bg-emerald-600 hover:bg-emerald-700 text-white">Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Products Tab
function ProductsTab({ token, categories }: { token: string; categories: any[] }) {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editItem, setEditItem] = useState<any | null>(null)
  const [form, setForm] = useState({ name: '', slug: '', price: '', description: '', image: '', badge: 'none', categoryId: '', active: 'true' })
  const { toast } = useToast()

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/products', { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setProducts(Array.isArray(data) ? data : (data.products || []))
    } catch {
      // fail
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const handleSave = async () => {
    try {
      const url = editItem ? `/api/admin/products/${editItem.id}` : '/api/admin/products'
      const method = editItem ? 'PUT' : 'POST'
      const body = {
        name: form.name,
        slug: form.slug || form.name.toLowerCase().replace(/\s+/g, '-'),
        price: parseInt(form.price) || 0,
        description: form.description,
        image: form.image,
        badge: form.badge === 'none' ? null : form.badge,
        categoryId: form.categoryId,
        active: form.active === 'true',
      }
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast({ title: 'Berhasil!', description: editItem ? 'Produk diperbarui' : 'Produk ditambahkan' })
      setDialogOpen(false)
      fetchProducts()
    } catch {
      toast({ title: 'Gagal', description: 'Tidak dapat menyimpan', variant: 'destructive' })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus produk ini?')) return
    try {
      await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      toast({ title: 'Dihapus', description: 'Produk berhasil dihapus' })
      fetchProducts()
    } catch {
      toast({ title: 'Gagal', description: 'Tidak dapat menghapus', variant: 'destructive' })
    }
  }

  const openAdd = () => {
    setEditItem(null)
    setForm({ name: '', slug: '', price: '', description: '', image: '', badge: 'none', categoryId: categories[0]?.id || '', active: 'true' })
    setDialogOpen(true)
  }

  const openEdit = (prod: any) => {
    setEditItem(prod)
    setForm({
      name: prod.name,
      slug: prod.slug,
      price: String(prod.price),
      description: prod.description || '',
      image: prod.image || '',
      badge: prod.badge || 'none',
      categoryId: prod.categoryId,
      active: String(prod.active),
    })
    setDialogOpen(true)
  }

  const formatPrice = (price: number) => `Rp ${price.toLocaleString('id-ID')}`

  if (loading) return <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Produk</h3>
        <Button size="sm" onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1">
          <Plus className="h-3.5 w-3.5" /> Tambah
        </Button>
      </div>
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Produk</TableHead>
              <TableHead className="text-xs">Harga</TableHead>
              <TableHead className="text-xs">Badge</TableHead>
              <TableHead className="text-xs w-20">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">Belum ada produk</TableCell></TableRow>
            ) : products.map(prod => (
              <TableRow key={prod.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {prod.image ? (
                      <img src={prod.image} alt="" className="w-8 h-8 object-contain rounded" />
                    ) : (
                      <div className="w-8 h-8 rounded bg-muted flex items-center justify-center text-xs font-bold">{prod.name[0]}</div>
                    )}
                    <div>
                      <p className="text-sm font-medium">{prod.name}</p>
                      <p className="text-xs text-muted-foreground">{prod.category?.name}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm font-semibold text-emerald-600">{formatPrice(prod.price)}</TableCell>
                <TableCell>
                  {prod.badge ? (
                    <Badge className={`text-[10px] ${prod.badge === 'TERLARIS' ? 'bg-emerald-500' : 'bg-amber-500'} text-white`}>
                      {prod.badge}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(prod)} className="h-7 w-7 p-0"><Edit className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(prod.id)} className="h-7 w-7 p-0 text-red-600"><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editItem ? 'Edit Produk' : 'Tambah Produk'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nama Produk</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Spotify Premium" />
            </div>
            <div className="space-y-1.5">
              <Label>Slug</Label>
              <Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="spotify-premium" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Harga (Rp)</Label>
                <Input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} placeholder="25000" />
              </div>
              <div className="space-y-1.5">
                <Label>Badge</Label>
                <Select value={form.badge} onValueChange={v => setForm(f => ({ ...f, badge: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Tidak ada</SelectItem>
                    <SelectItem value="TERLARIS">🔥 TERLARIS</SelectItem>
                    <SelectItem value="TERPOPULER">⭐ TERPOPULER</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Select value={form.categoryId} onValueChange={v => setForm(f => ({ ...f, categoryId: v }))}>
                <SelectTrigger><SelectValue placeholder="Pilih kategori" /></SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Deskripsi</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Deskripsi produk" rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label>Image URL</Label>
              <Input value={form.image} onChange={e => setForm(f => ({ ...f, image: e.target.value }))} placeholder="/products/spotify.svg" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
            <Button onClick={handleSave} className="bg-emerald-600 hover:bg-emerald-700 text-white">Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Stock (Accounts) Tab
function StockTab({ token, products }: { token: string; products: any[] }) {
  const [accounts, setAccounts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedProductId, setSelectedProductId] = useState('')
  const [bulkText, setBulkText] = useState('')
  const { toast } = useToast()

  const fetchAccounts = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/accounts', { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setAccounts(Array.isArray(data) ? data : (data.accounts || []))
    } catch {
      // fail
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { fetchAccounts() }, [fetchAccounts])

  const handleAddAccounts = async () => {
    if (!selectedProductId || !bulkText.trim()) {
      toast({ title: 'Error', description: 'Pilih produk dan masukkan akun', variant: 'destructive' })
      return
    }

    try {
      const lines = bulkText.trim().split('\n').filter(l => l.trim())
      const accountData = lines.map(line => {
        const parts = line.split('|')
        return {
          email: parts[0]?.trim() || '',
          password: parts[1]?.trim() || '',
          keterangan: parts[2]?.trim() || null,
          productId: selectedProductId,
        }
      }).filter(a => a.email && a.password)

      if (accountData.length === 0) {
        toast({ title: 'Error', description: 'Format tidak valid', variant: 'destructive' })
        return
      }

      for (const account of accountData) {
        await fetch('/api/admin/accounts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(account),
        })
      }

      toast({ title: 'Berhasil!', description: `${accountData.length} akun ditambahkan` })
      setDialogOpen(false)
      setBulkText('')
      fetchAccounts()
    } catch {
      toast({ title: 'Gagal', description: 'Tidak dapat menambahkan akun', variant: 'destructive' })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus akun ini?')) return
    try {
      await fetch(`/api/admin/accounts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      toast({ title: 'Dihapus', description: 'Akun berhasil dihapus' })
      fetchAccounts()
    } catch {
      toast({ title: 'Gagal', description: 'Tidak dapat menghapus', variant: 'destructive' })
    }
  }

  // Group accounts by product
  const accountsByProduct = products.map(prod => ({
    ...prod,
    accounts: accounts.filter((a: any) => a.productId === prod.id),
    availableAccounts: accounts.filter((a: any) => a.productId === prod.id && !a.delivered),
  }))

  if (loading) return <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Stok Akun</h3>
        <Button size="sm" onClick={() => { setSelectedProductId(products[0]?.id || ''); setDialogOpen(true) }} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1">
          <Plus className="h-3.5 w-3.5" /> Tambah Stok
        </Button>
      </div>

      <div className="space-y-3">
        {accountsByProduct.map(prod => (
          <Card key={prod.id}>
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {prod.image ? (
                    <img src={prod.image} alt="" className="w-8 h-8 object-contain rounded" />
                  ) : (
                    <div className="w-8 h-8 rounded bg-muted flex items-center justify-center text-xs font-bold">{prod.name[0]}</div>
                  )}
                  <div>
                    <p className="text-sm font-semibold">{prod.name}</p>
                    <p className="text-xs text-muted-foreground">{prod.category?.name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="outline" className={prod.availableAccounts.length > 0 ? 'border-emerald-300 text-emerald-700' : 'border-red-300 text-red-700'}>
                    Stok: {prod.availableAccounts.length}
                  </Badge>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Total: {prod.accounts.length}</p>
                </div>
              </div>
              {prod.accounts.length > 0 && (
                <div className="mt-2 max-h-32 overflow-y-auto">
                  {prod.accounts.slice(0, 10).map((acc: any) => (
                    <div key={acc.id} className="flex items-center justify-between py-1 border-t text-xs">
                      <span className="font-mono truncate flex-1 mr-2">{acc.email}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {acc.delivered && <Badge className="bg-emerald-500 text-white text-[9px] px-1 py-0">Terkirim</Badge>}
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(acc.id)} className="h-5 w-5 p-0 text-red-500">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {prod.accounts.length > 10 && (
                    <p className="text-[10px] text-muted-foreground text-center py-1">
                      +{prod.accounts.length - 10} lainnya
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {accountsByProduct.length === 0 && (
          <div className="text-center py-8 text-sm text-muted-foreground border rounded-lg">
            Belum ada produk. Tambahkan produk terlebih dahulu.
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Tambah Stok Akun</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Produk</Label>
              <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                <SelectTrigger><SelectValue placeholder="Pilih produk" /></SelectTrigger>
                <SelectContent>
                  {products.map(prod => (
                    <SelectItem key={prod.id} value={prod.id}>{prod.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Akun (format: email|password|keterangan)</Label>
              <p className="text-xs text-muted-foreground">Satu akun per baris. Keterangan opsional.</p>
              <Textarea
                value={bulkText}
                onChange={e => setBulkText(e.target.value)}
                placeholder={"email1@gmail.com|password1|Keterangan 1\nemail2@gmail.com|password2|Keterangan 2"}
                rows={6}
                className="font-mono text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
            <Button onClick={handleAddAccounts} className="bg-emerald-600 hover:bg-emerald-700 text-white">Tambah</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Transactions Tab
function TransactionsTab({ token }: { token: string }) {
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const { toast } = useToast()

  const fetchTransactions = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (statusFilter) params.set('status', statusFilter)
      if (search) params.set('search', search)
      params.set('page', String(page))
      params.set('limit', '20')

      const res = await fetch(`/api/admin/transactions?${params}`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setTransactions(data.transactions || [])
    } catch {
      // fail
    } finally {
      setLoading(false)
    }
  }, [token, statusFilter, search, page])

  useEffect(() => { fetchTransactions() }, [fetchTransactions])

  const formatPrice = (price: number) => `Rp ${price.toLocaleString('id-ID')}`

  if (loading) return <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        <h3 className="font-semibold">Transaksi</h3>
        <div className="flex gap-2 items-center">
          <Input
            placeholder="Cari invoice..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-40 h-8 text-sm"
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32 h-8 text-sm"><SelectValue placeholder="Semua Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">Semua</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="SUCCESS">Success</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={fetchTransactions} className="h-8">
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Invoice</TableHead>
              <TableHead className="text-xs">Produk</TableHead>
              <TableHead className="text-xs">Jumlah</TableHead>
              <TableHead className="text-xs">Status</TableHead>
              <TableHead className="text-xs">Tanggal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">Belum ada transaksi</TableCell></TableRow>
            ) : transactions.map(tx => (
              <TableRow key={tx.id}>
                <TableCell className="font-mono text-xs">{tx.invoice}</TableCell>
                <TableCell className="text-sm">{tx.product?.name || tx.productId}</TableCell>
                <TableCell className="text-sm font-semibold">{formatPrice(tx.amount)}</TableCell>
                <TableCell>
                  <Badge className={`text-[10px] ${
                    tx.status === 'SUCCESS' ? 'bg-emerald-500 text-white' :
                    tx.status === 'PENDING' ? 'bg-amber-500 text-white' :
                    'bg-red-500 text-white'
                  }`}>
                    {tx.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {new Date(tx.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between mt-3">
        <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <span className="text-sm text-muted-foreground">Halaman {page}</span>
        <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={transactions.length < 20}>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}

// Banners Tab
function BannersTab({ token }: { token: string }) {
  const [banners, setBanners] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editItem, setEditItem] = useState<any | null>(null)
  const [form, setForm] = useState({ image: '', title: '', order: '0' })
  const { toast } = useToast()

  const fetchBanners = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/banners', { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setBanners(Array.isArray(data) ? data : (data.banners || []))
    } catch {
      // fail
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { fetchBanners() }, [fetchBanners])

  const handleSave = async () => {
    try {
      const url = editItem ? `/api/admin/banners/${editItem.id}` : '/api/admin/banners'
      const method = editItem ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ image: form.image, title: form.title, order: parseInt(form.order) }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast({ title: 'Berhasil!', description: editItem ? 'Banner diperbarui' : 'Banner ditambahkan' })
      setDialogOpen(false)
      fetchBanners()
    } catch {
      toast({ title: 'Gagal', description: 'Tidak dapat menyimpan', variant: 'destructive' })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus banner ini?')) return
    try {
      await fetch(`/api/admin/banners/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      toast({ title: 'Dihapus', description: 'Banner berhasil dihapus' })
      fetchBanners()
    } catch {
      toast({ title: 'Gagal', description: 'Tidak dapat menghapus', variant: 'destructive' })
    }
  }

  const openAdd = () => {
    setEditItem(null)
    setForm({ image: '', title: '', order: '0' })
    setDialogOpen(true)
  }

  const openEdit = (banner: any) => {
    setEditItem(banner)
    setForm({ image: banner.image, title: banner.title || '', order: String(banner.order) })
    setDialogOpen(true)
  }

  if (loading) return <div className="space-y-2">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Banner</h3>
        <Button size="sm" onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1">
          <Plus className="h-3.5 w-3.5" /> Tambah
        </Button>
      </div>
      <div className="space-y-3">
        {banners.length === 0 ? (
          <div className="text-center py-8 text-sm text-muted-foreground border rounded-lg">Belum ada banner</div>
        ) : banners.map(banner => (
          <Card key={banner.id}>
            <CardContent className="p-3">
              <div className="flex items-center gap-3">
                <div className="w-20 h-10 rounded overflow-hidden bg-muted shrink-0">
                  <img src={banner.image} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{banner.title || 'Tanpa judul'}</p>
                  <p className="text-xs text-muted-foreground">Urutan: {banner.order}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(banner)} className="h-7 w-7 p-0"><Edit className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(banner.id)} className="h-7 w-7 p-0 text-red-600"><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editItem ? 'Edit Banner' : 'Tambah Banner'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Image URL</Label>
              <Input value={form.image} onChange={e => setForm(f => ({ ...f, image: e.target.value }))} placeholder="/banner/banner1.svg" />
            </div>
            <div className="space-y-1.5">
              <Label>Judul</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Judul banner" />
            </div>
            <div className="space-y-1.5">
              <Label>Urutan</Label>
              <Input type="number" value={form.order} onChange={e => setForm(f => ({ ...f, order: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
            <Button onClick={handleSave} className="bg-emerald-600 hover:bg-emerald-700 text-white">Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Settings Tab - Admin settings returns array of {key, value}
function SettingsTab({ token }: { token: string }) {
  const [settingsMap, setSettingsMap] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/settings', { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      // API returns array of { key, value, ... }
      if (Array.isArray(data)) {
        const map: Record<string, string> = {}
        for (const s of data) {
          map[s.key] = s.value
        }
        setSettingsMap(map)
      } else {
        setSettingsMap(data)
      }
    } catch {
      // fail
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { fetchSettings() }, [fetchSettings])

  const handleSave = async () => {
    setSaving(true)
    try {
      // Convert map to array format for API
      const settingsArray = Object.entries(settingsMap).map(([key, value]) => ({ key, value }))
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ settings: settingsArray }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast({ title: 'Berhasil!', description: 'Pengaturan disimpan' })
    } catch {
      toast({ title: 'Gagal', description: 'Tidak dapat menyimpan', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>

  const settingFields = [
    { key: 'site_name', label: 'Nama Situs', placeholder: 'AkunPremium Store' },
    { key: 'site_logo', label: 'Logo URL', placeholder: '/logo.svg' },
    { key: 'whatsapp', label: 'WhatsApp', placeholder: '6281234567890' },
    { key: 'instagram', label: 'Instagram', placeholder: 'username' },
    { key: 'telegram', label: 'Telegram', placeholder: 'username' },
  ]

  const pakasirFields = [
    { key: 'pakasir_project_slug', label: 'Project Slug', placeholder: 'your_project_slug' },
    { key: 'pakasir_api_key', label: 'API Key', placeholder: 'your_api_key' },
    { key: 'pakasir_callback_url', label: 'Callback URL', placeholder: 'https://yourdomain.com/api/pakasir/callback' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold mb-3">Pengaturan Situs</h3>
        <div className="space-y-3">
          {settingFields.map(field => (
            <div key={field.key} className="space-y-1.5">
              <Label>{field.label}</Label>
              <Input
                value={settingsMap[field.key] || ''}
                onChange={e => setSettingsMap(s => ({ ...s, [field.key]: e.target.value }))}
                placeholder={field.placeholder}
              />
            </div>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="font-semibold mb-1">💳 Konfigurasi Pakasir (QRIS Payment)</h3>
        <p className="text-xs text-muted-foreground mb-3">Hanya butuh Project Slug & API Key. Callback URL opsional (otomatis jika dikosongkan).</p>
        <div className="space-y-3">
          {pakasirFields.map(field => (
            <div key={field.key} className="space-y-1.5">
              <Label>{field.label}</Label>
              <Input
                value={settingsMap[field.key] || ''}
                onChange={e => setSettingsMap(s => ({ ...s, [field.key]: e.target.value }))}
                placeholder={field.placeholder}
                type={field.key === 'pakasir_api_key' ? 'password' : 'text'}
              />
            </div>
          ))}
        </div>
      </div>

      <Button onClick={handleSave} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Settings className="h-4 w-4" />}
        Simpan Pengaturan
      </Button>
    </div>
  )
}

// Main AdminPanel
export default function AdminPanel() {
  const { adminToken, setAdminToken, adminPage, setAdminPage, setPage } = useAppStore()
  const [categories, setCategories] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const { toast } = useToast()

  // Fetch categories and products for use in sub-components
  useEffect(() => {
    if (!adminToken) return
    const headers = { Authorization: `Bearer ${adminToken}` }
    
    fetch('/api/admin/categories', { headers })
      .then(res => res.json())
      .then(data => setCategories(Array.isArray(data) ? data : (data.categories || [])))
      .catch(() => {})

    fetch('/api/admin/products', { headers })
      .then(res => res.json())
      .then(data => setProducts(Array.isArray(data) ? data : (data.products || [])))
      .catch(() => {})
  }, [adminToken])

  const handleLogout = () => {
    setAdminToken(null)
    setPage('home')
    toast({ title: 'Logout', description: 'Anda telah keluar' })
  }

  if (!adminToken) {
    return <AdminLogin onLogin={(token) => setAdminToken(token)} />
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'categories', label: 'Kategori', icon: Tags },
    { id: 'products', label: 'Produk', icon: Package },
    { id: 'stock', label: 'Stok', icon: Box },
    { id: 'transactions', label: 'Transaksi', icon: ShoppingCart },
    { id: 'banners', label: 'Banner', icon: Image },
    { id: 'settings', label: 'Setting', icon: Settings },
  ]

  return (
    <div className="container mx-auto px-4 py-4 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-600" />
            Admin Panel
          </h2>
          <p className="text-xs text-muted-foreground">Kelola toko Anda</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleLogout} className="gap-1.5 text-red-600">
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </Button>
      </div>

      {/* Mobile Tab Selector */}
      <div className="md:hidden mb-4">
        <Select value={adminPage} onValueChange={setAdminPage}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {tabs.map(tab => (
              <SelectItem key={tab.id} value={tab.id}>
                <div className="flex items-center gap-2">
                  <tab.icon className="h-3.5 w-3.5" />
                  {tab.label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Desktop Tabs */}
      <Tabs value={adminPage} onValueChange={setAdminPage} className="hidden md:block">
        <TabsList className="w-full justify-start flex-wrap h-auto gap-1 bg-muted/50 p-1 mb-4">
          {tabs.map(tab => (
            <TabsTrigger key={tab.id} value={tab.id} className="gap-1.5 text-xs data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Content */}
      <div className="mt-4">
        {adminPage === 'dashboard' && <DashboardTab token={adminToken} />}
        {adminPage === 'categories' && <CategoriesTab token={adminToken} />}
        {adminPage === 'products' && <ProductsTab token={adminToken} categories={categories} />}
        {adminPage === 'stock' && <StockTab token={adminToken} products={products} />}
        {adminPage === 'transactions' && <TransactionsTab token={adminToken} />}
        {adminPage === 'banners' && <BannersTab token={adminToken} />}
        {adminPage === 'settings' && <SettingsTab token={adminToken} />}
      </div>
    </div>
  )
}
