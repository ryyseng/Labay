'use client'

import { Badge } from '@/components/ui/badge'
import { useAppStore } from './store'
import { motion } from 'framer-motion'

interface ProductCardProps {
  product: {
    id: string
    name: string
    slug: string
    price: number
    image?: string | null
    badge?: string | null
    description?: string | null
    _count?: { accounts: number }
    category?: { name: string }
  }
}

export default function ProductCard({ product }: ProductCardProps) {
  const { setSelectedProduct, setPurchaseDialogOpen } = useAppStore()
  const stock = product._count?.accounts || 0
  const isOutOfStock = stock === 0

  const handleClick = () => {
    if (isOutOfStock) return
    setSelectedProduct(product)
    setPurchaseDialogOpen(true)
  }

  const formatPrice = (price: number) => {
    return `Rp ${price.toLocaleString('id-ID')}`
  }

  return (
    <motion.div
      whileHover={!isOutOfStock ? { y: -4, boxShadow: '0 10px 30px -5px rgba(16,185,129,0.15)' } : {}}
      whileTap={!isOutOfStock ? { scale: 0.98 } : {}}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={handleClick}
      className={`group cursor-pointer rounded-xl border bg-card overflow-hidden transition-colors ${
        isOutOfStock ? 'opacity-60 cursor-not-allowed' : 'hover:border-emerald-300 dark:hover:border-emerald-700'
      }`}
    >
      {/* Image Area */}
      <div className="relative aspect-square bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center p-3 overflow-hidden">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full rounded-lg bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30 flex items-center justify-center">
            <span className="text-3xl font-bold text-emerald-600/50">{product.name[0]}</span>
          </div>
        )}

        {/* Badge */}
        {product.badge && (
          <Badge
            className={`absolute top-2 left-2 text-[10px] px-1.5 py-0 h-5 font-semibold ${
              product.badge === 'TERLARIS'
                ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                : 'bg-amber-500 hover:bg-amber-600 text-white'
            }`}
          >
            {product.badge === 'TERLARIS' ? '🔥 TERLARIS' : '⭐ TERPOPULER'}
          </Badge>
        )}

        {/* Out of stock overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
            <span className="text-xs font-bold text-destructive bg-background px-2 py-1 rounded">HABIS</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-2.5 md:p-3">
        <h3 className="text-xs md:text-sm font-semibold leading-tight line-clamp-2 mb-1">
          {product.name}
        </h3>
        {product.category && (
          <p className="text-[10px] text-muted-foreground mb-1">{product.category.name}</p>
        )}
        <p className="text-sm md:text-base font-bold text-emerald-600 dark:text-emerald-400">
          {formatPrice(product.price)}
        </p>
        <p className={`text-[10px] mt-1 ${isOutOfStock ? 'text-red-500 font-semibold' : 'text-muted-foreground'}`}>
          {isOutOfStock ? 'Stok Habis' : `Stok: ${stock}`}
        </p>
      </div>
    </motion.div>
  )
}
