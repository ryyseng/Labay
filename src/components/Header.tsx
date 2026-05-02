'use client'

import { useState, useEffect } from 'react'
import { useAppStore } from './store'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet'
import { Menu, Search, Shield, X } from 'lucide-react'

interface Category {
  id: string
  name: string
  slug: string
}

interface Settings {
  site_name: string
  site_logo: string
  whatsapp: string
  instagram: string
  telegram: string
}

export default function Header() {
  const { setPage, categoryFilter, setCategoryFilter, page } = useAppStore()
  const [categories, setCategories] = useState<Category[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => Array.isArray(data) ? setCategories(data) : setCategories(data.categories || []))
      .catch(() => {})

    fetch('/api/settings')
      .then(res => res.json())
      .then(data => setSettings(data))
      .catch(() => {})
  }, [])

  const handleCategoryClick = (categoryId: string | null) => {
    setCategoryFilter(categoryId)
    if (page !== 'home') setPage('home')
    setMobileOpen(false)
  }

  const siteName = settings?.site_name || 'AkunPremium Store'

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4">
        <div className="flex h-14 items-center justify-between">
          {/* Logo */}
          <button
            onClick={() => { setPage('home'); setCategoryFilter(null) }}
            className="flex items-center gap-2 shrink-0"
          >
            {settings?.site_logo ? (
              <img src={settings.site_logo} alt={siteName} className="h-8 w-8 rounded" />
            ) : (
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-sm">
                A
              </div>
            )}
            <span className="font-bold text-sm md:text-base bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
              {siteName}
            </span>
          </button>

          {/* Desktop Navigation - Categories */}
          <div className="hidden md:flex items-center gap-1 flex-1 mx-6 overflow-x-auto">
            <Button
              variant={categoryFilter === null ? 'default' : 'ghost'}
              size="sm"
              onClick={() => handleCategoryClick(null)}
              className={categoryFilter === null ? 'bg-emerald-600 hover:bg-emerald-700 text-white shrink-0' : 'shrink-0'}
            >
              Semua
            </Button>
            {categories.map(cat => (
              <Button
                key={cat.id}
                variant={categoryFilter === cat.id ? 'default' : 'ghost'}
                size="sm"
                onClick={() => handleCategoryClick(cat.id)}
                className={categoryFilter === cat.id ? 'bg-emerald-600 hover:bg-emerald-700 text-white shrink-0' : 'shrink-0'}
              >
                {cat.name}
              </Button>
            ))}
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage('check')}
              className="gap-1.5"
            >
              <Search className="h-4 w-4" />
              Cek Transaksi
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage('admin')}
              className="text-muted-foreground gap-1"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </Button>
          </div>

          {/* Mobile Menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="sm">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 p-0">
              <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between p-4 border-b">
                  <span className="font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                    {siteName}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => setMobileOpen(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Kategori</p>
                  <Button
                    variant={categoryFilter === null ? 'default' : 'ghost'}
                    className={`w-full justify-start ${categoryFilter === null ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
                    onClick={() => handleCategoryClick(null)}
                  >
                    Semua Produk
                  </Button>
                  {categories.map(cat => (
                    <Button
                      key={cat.id}
                      variant={categoryFilter === cat.id ? 'default' : 'ghost'}
                      className={`w-full justify-start ${categoryFilter === cat.id ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
                      onClick={() => handleCategoryClick(cat.id)}
                    >
                      {cat.name}
                    </Button>
                  ))}

                  <div className="pt-4 border-t mt-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Lainnya</p>
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-2"
                      onClick={() => { setPage('check'); setMobileOpen(false) }}
                    >
                      <Search className="h-4 w-4" />
                      Cek Transaksi
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-2"
                      onClick={() => { setPage('admin'); setMobileOpen(false) }}
                    >
                      <Shield className="h-4 w-4" />
                      Admin Panel
                    </Button>
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Mobile Category Scroll */}
        <div className="md:hidden flex gap-1.5 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          <Button
            variant={categoryFilter === null ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleCategoryClick(null)}
            className={`shrink-0 text-xs h-7 ${categoryFilter === null ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
          >
            Semua
          </Button>
          {categories.map(cat => (
            <Button
              key={cat.id}
              variant={categoryFilter === cat.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleCategoryClick(cat.id)}
              className={`shrink-0 text-xs h-7 ${categoryFilter === cat.id ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
            >
              {cat.name}
            </Button>
          ))}
        </div>
      </div>
    </header>
  )
}
