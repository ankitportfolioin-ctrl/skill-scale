'use client'

import Link from 'next/link'
import { ArrowUpRight, Plus, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Product } from '@/lib/cms/content'
import { ProductCoverImage } from '@/components/product-cover-image'

export function ProductCard({
  product,
  currency = '₹',
  onAdd,
  onSelect,
}: {
  product: Product
  currency?: string
  onAdd: (product: Product) => void
  onSelect?: (product: Product) => void
}) {
  return (
    <article
      tabIndex={0}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_18px_45px_-22px_rgba(49,46,129,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <Link
        href={`/ebooks/${product.slug}`}
        className="relative block cursor-pointer"
      >
        <ProductCoverImage
          src={product.image}
          alt={product.imageAlt || product.title}
          title={product.title}
          author={product.creator}
          category={product.category}
          variant="card"
          badge={product.badge}
        />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-3 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[10px] sm:text-xs">
          <span className="font-semibold uppercase tracking-[0.12em] text-primary">{product.category}</span>
          <span className="text-muted-foreground">{product.format}</span>
        </div>
        <div>
          <h3 className="font-heading text-sm sm:text-lg font-semibold leading-snug tracking-tight text-foreground group-hover:text-primary transition-colors">
            <Link href={`/ebooks/${product.slug}`} className="hover:underline">
              {product.title}
            </Link>
          </h3>
          <p className="mt-1 truncate text-xs sm:text-sm text-muted-foreground">by {product.creator}</p>
        </div>
        <p className="hidden sm:line-clamp-2 sm:block text-sm leading-6 text-muted-foreground">{product.shortDescription}</p>
        <div className="mt-auto flex items-center gap-1.5 pt-1 text-sm">
          <Star aria-hidden="true" className="size-4 fill-highlight text-highlight" />
          <span className="font-semibold text-foreground">{product.rating}</span>
          <span className="text-muted-foreground">({product.reviews})</span>
        </div>
        <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-lg sm:text-xl font-bold text-foreground">
              {currency}{product.price}
            </span>
            {product.compareAtPrice && (
              <span className="text-xs text-muted-foreground line-through">
                {currency}{product.compareAtPrice}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Link
              href={`/ebooks/${product.slug}`}
              className="inline-flex h-10 sm:h-9 items-center justify-center rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition hover:bg-muted hover:text-primary"
            >
              Details
            </Link>
            <Button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onAdd(product)
              }}
              className="h-10 sm:h-9 bg-success px-3 text-xs text-success-foreground hover:bg-success/90"
            >
              <Plus data-icon="inline-start" className="size-3.5 mr-1" />
              Add
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}
