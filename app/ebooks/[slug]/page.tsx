import { EbookDetailInteractiveClient } from '@/components/ebook-detail-interactive-client'
import { fetchProductBySlug } from '@/lib/products/products-service'
import { productToEbook, type EbookItem } from '@/lib/ebooks-data'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

interface PageProps {
  params: Promise<{ slug: string }>
}

export const dynamic = 'force-dynamic'
export const dynamicParams = true

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await fetchProductBySlug(decodeURIComponent(slug).trim())
  if (!product) return { title: 'E-Book Not Found | NextSkills', robots: { index: false, follow: false } }
  return {
    title: `${product.title} | NextSkills`,
    description: product.shortDescription || product.description,
    alternates: { canonical: `/ebooks/${product.slug}` },
    openGraph: {
      title: product.title,
      description: product.shortDescription || product.description,
      type: 'book',
      images: product.image ? [{ url: product.image, alt: product.imageAlt || product.title }] : undefined,
    },
  }
}

export default async function EbookDetailPage({ params }: PageProps) {
  const { slug } = await params
  const decodedSlug = decodeURIComponent(slug).trim()

  // Query the dedicated /products collection where slug == params.slug
  let initialBook: EbookItem | undefined
  let productFound = false
  try {
    const product = await fetchProductBySlug(decodedSlug)
    if (product) {
      initialBook = productToEbook(product)
      productFound = true
    }
  } catch (err) {
    console.warn('Notice: Server fetch from /products failed, falling back:', err)
  }

  if (!productFound) notFound()

  return <EbookDetailInteractiveClient slug={slug} initialBook={initialBook} />
}
