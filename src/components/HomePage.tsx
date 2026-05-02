'use client'

import { useState, useEffect } from 'react'
import { useAppStore } from './store'
import ProductCard from './ProductCard'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronLeft, ChevronRight, PackageOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

interface Product {
  id: string
  name: string
  slug: string
  price: number
  image?: string | null
  badge?: string | null
  description?: string | null
  _count: { accounts: number }
  category: { name: string; id: string }
  categoryId: string
}

interface Banner {
  id: string
  image: string
  title?: string | null
  order: number
}

export default function HomePage() {
  const { categoryFilter } = useAppStore()
  const [products, setProducts] = useState<Product[]>([])
  const [banners, setBanners] = useState<Banner[]>([])
  const [loading, setLoading] = useState(true)
  const [currentBanner, setCurrentBanner] = useState(0)

  // Fetch products based on category filter
  useEffect(() => {
    let cancelled = false
    const fetchData = async () => {
      setLoading(true)
      const url = categoryFilter
        ? `/api/products?categoryId=${categoryFilter}`
        : '/api/products'

      try {
        const res = await fetch(url)
        const data = await res.json()
        if (!cancelled) {
          // API returns flat array
          const prods = Array.isArray(data) ? data : (data.products || [])
          setProducts(prods)
        }
      } catch {
        if (!cancelled) setProducts([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()
    return () => { cancelled = true }
  }, [categoryFilter])

  // Fetch banners
  useEffect(() => {
    fetch('/api/banners')
      .then(res => res.json())
      .then(data => {
        const b = Array.isArray(data) ? data : (data.banners || [])
        setBanners(b)
      })
      .catch(() => {})
  }, [])

  // Auto-rotate banners
  useEffect(() => {
    if (banners.length <= 1) return
    const interval = setInterval(() => {
      setCurrentBanner(prev => (prev + 1) % banners.length)
    }, 5000)
    return () => clearInterval(interval)
  }, [banners.length])

  const nextBanner = () => {
    if (banners.length === 0) return
    setCurrentBanner(prev => (prev + 1) % banners.length)
  }

  const prevBanner = () => {
    if (banners.length === 0) return
    setCurrentBanner(prev => (prev - 1 + banners.length) % banners.length)
  }

  return (
    <div className="container mx-auto px-4 py-4 md:py-6">
      {/* Banner Carousel */}
      {banners.length > 0 && (
        <div className="relative rounded-xl overflow-hidden mb-4 md:mb-6 aspect-[3/1] md:aspect-[4/1] bg-muted">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentBanner}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0"
            >
              <img
                src={banners[currentBanner].image}
                alt={banners[currentBanner].title || 'Banner'}
                className="w-full h-full object-cover"
              />
              {banners[currentBanner].title && (
                <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent flex items-center">
                  <div className="p-4 md:p-8">
                    <h2 className="text-white text-sm md:text-2xl font-bold max-w-md">
                      {banners[currentBanner].title}
                    </h2>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {banners.length > 1 && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={prevBanner}
                className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 bg-black/30 hover:bg-black/50 text-white rounded-full"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={nextBanner}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 bg-black/30 hover:bg-black/50 text-white rounded-full"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                {banners.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentBanner(i)}
                    className={`w-1.5 h-1.5 rounded-full transition-all ${
                      i === currentBanner ? 'bg-white w-4' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Section Title */}
      <div className="mb-3 md:mb-4">
        <h2 className="text-lg md:text-xl font-bold">
          {categoryFilter ? 'Kategori Produk' : 'Semua Produk'}
        </h2>
        <p className="text-xs md:text-sm text-muted-foreground">
          Pilih akun premium yang Anda butuhkan
        </p>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-xl border overflow-hidden">
              <Skeleton className="aspect-square" />
              <div className="p-3 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16">
          <PackageOpen className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground font-medium">Belum ada produk</p>
          <p className="text-xs text-muted-foreground mt-1">Produk akan muncul setelah ditambahkan admin</p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4"
        >
          {products.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.3) }}
            >
              <ProductCard product={product} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  )
}
