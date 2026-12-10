import { supabase } from '@/lib/supabase'
import { type Product } from '@/lib/cms/content'
import { generateSlug } from '@/lib/products/products-service'
import { formatGoogleDriveImageUrl } from '@/lib/cms/drive'

export interface SupabaseDiagnostics {
  connected: boolean
  url: string
  tableExists: boolean
  productCount: number
  buckets: string[]
  error: string | null
  lastChecked: string
}

/**
 * Convert a frontend Product entity into a Postgres-compatible Supabase row.
 */
export function productToSupabaseRow(product: Product): Record<string, any> {
  const cleanSlug = product.slug?.trim()
    ? generateSlug(product.slug)
    : generateSlug(product.title)

  return {
    id: product.id,
    slug: cleanSlug,
    title: product.title || 'Untitled Product',
    creator: product.creator || 'NextSkills',
    category: product.category || 'Guides',
    short_description: product.shortDescription || '',
    description: product.description || '',
    price: typeof product.price === 'number' ? product.price : 0,
    compare_at_price: typeof product.compareAtPrice === 'number' ? product.compareAtPrice : null,
    rating: typeof product.rating === 'number' ? product.rating : 5,
    reviews: typeof product.reviews === 'number' ? product.reviews : 0,
    sales: typeof product.sales === 'number' ? product.sales : 0,
    inventory: typeof product.inventory === 'number' ? product.inventory : null,
    format: product.format || 'Digital download',
    image: formatGoogleDriveImageUrl(product.image) || '/products/design-system.png',
    image_alt: product.imageAlt || product.title,
    badge: product.badge || '',
    portrait: Boolean(product.portrait),
    featured: Boolean(product.featured),
    published: product.published !== false,
    license: product.license || 'Personal use',
    requirements: product.requirements || 'PDF reader',
    features: Array.isArray(product.features) ? product.features : [],
    updated_at: new Date().toISOString(),
  }
}

/**
 * Convert a Supabase Postgres row back into the frontend Product interface.
 * Handles both snake_case and camelCase column definitions.
 */
export function supabaseRowToProduct(row: Record<string, any>): Product {
  return {
    id: String(row.id),
    slug: String(row.slug || generateSlug(row.title || 'product')),
    title: String(row.title || 'Untitled Product'),
    creator: String(row.creator || 'NextSkills'),
    category: String(row.category || 'Guides'),
    shortDescription: String(row.short_description || row.shortDescription || ''),
    description: String(row.description || ''),
    price: Number(row.price ?? 0),
    compareAtPrice: row.compare_at_price != null ? Number(row.compare_at_price) : (row.compareAtPrice != null ? Number(row.compareAtPrice) : null),
    rating: Number(row.rating ?? 5),
    reviews: Number(row.reviews ?? 0),
    sales: Number(row.sales ?? 0),
    inventory: row.inventory != null ? Number(row.inventory) : null,
    format: String(row.format || 'Digital download'),
    image: formatGoogleDriveImageUrl(String(row.image || '/products/design-system.png')),
    imageAlt: String(row.image_alt || row.imageAlt || row.title || ''),
    badge: String(row.badge || ''),
    portrait: Boolean(row.portrait),
    featured: Boolean(row.featured),
    published: row.published !== false,
    license: String(row.license || 'Personal use'),
    requirements: String(row.requirements || 'None'),
    features: Array.isArray(row.features)
      ? row.features.map(String)
      : typeof row.features === 'string'
      ? row.features.split('\n').filter(Boolean)
      : [],
  }
}

/**
 * Diagnostic test to verify Supabase connection and check if products table exists.
 */
export async function testSupabaseStatus(): Promise<SupabaseDiagnostics> {
  const timestamp = new Date().toLocaleTimeString()
  try {
    // 1. Test products table
    const { count, error: tableError } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })

    let tableExists = true
    let productCount = 0
    let errorMessage: string | null = null

    if (tableError) {
      if (tableError.code === 'PGRST205' || tableError.message?.includes('not find the table')) {
        tableExists = false
        errorMessage = "Table 'public.products' is not created yet in Supabase."
      } else {
        errorMessage = tableError.message
      }
    } else {
      productCount = count ?? 0
    }

    // 2. Test storage buckets
    let buckets: string[] = []
    try {
      const { data: bucketList } = await supabase.storage.listBuckets()
      if (bucketList) {
        buckets = bucketList.map((b) => b.name)
      }
    } catch {
      // Storage listing is optional
    }

    return {
      connected: true,
      url: 'https://wxtzacrsjkypfsejnifc.supabase.co',
      tableExists,
      productCount,
      buckets,
      error: errorMessage,
      lastChecked: timestamp,
    }
  } catch (err: any) {
    return {
      connected: false,
      url: 'https://wxtzacrsjkypfsejnifc.supabase.co',
      tableExists: false,
      productCount: 0,
      buckets: [],
      error: err?.message || 'Connection failed',
      lastChecked: timestamp,
    }
  }
}

/**
 * Fetch all e-books and guides stored in Supabase.
 */
export async function fetchProductsFromSupabase(): Promise<{
  success: boolean
  products: Product[]
  error?: string
}> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('price', { ascending: false })

    if (error) {
      return { success: false, products: [], error: error.message }
    }

    if (!data || data.length === 0) {
      return { success: true, products: [] }
    }

    const products = data.map((row) => supabaseRowToProduct(row))
    return { success: true, products }
  } catch (err: any) {
    return { success: false, products: [], error: err?.message || 'Supabase fetch failed' }
  }
}

/**
 * Fetch a single product from Supabase by its unique slug.
 */
export async function fetchProductBySlugFromSupabase(slug: string): Promise<Product | null> {
  try {
    const cleanSlug = generateSlug(slug)
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('slug', cleanSlug)
      .maybeSingle()

    if (error || !data) {
      return null
    }

    return supabaseRowToProduct(data)
  } catch {
    return null
  }
}

/**
 * Save / Upsert an individual product or guide into the Supabase products table.
 */
export async function saveProductToSupabase(product: Product): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const row = productToSupabaseRow(product)
    const { error } = await supabase
      .from('products')
      .upsert(row, { onConflict: 'id' })

    if (error) {
      console.error('Supabase upsert product error:', error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (err: any) {
    console.error('Failed saving product to Supabase:', err)
    return { success: false, error: err?.message || 'Failed saving product to Supabase' }
  }
}

/**
 * Delete a product document from the Supabase products table.
 */
export async function deleteProductFromSupabase(productId: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId)

    if (error) {
      return { success: false, error: error.message }
    }
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed deleting product from Supabase' }
  }
}

/**
 * Upload an e-book file (PDF, EPUB, zip archive, or cover image) to Supabase Storage.
 */
export async function uploadEbookFileToSupabase(
  file: File,
  // Public images only. Paid e-book files live in the PRIVATE 'ebooks' bucket and are uploaded
  // from the Supabase dashboard (see README), never through a public URL.
  bucket = 'covers',
  folder = 'images'
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const fileExt = file.name.split('.').pop() || 'pdf'
    const fileName = `${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true,
      })

    if (error) {
      return { success: false, error: error.message }
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path)

    return { success: true, url: publicUrlData.publicUrl }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Upload to Supabase Storage failed' }
  }
}

/**
 * SQL Schema migration statement for Supabase SQL Editor.
 */
export function getSupabaseSetupSQL(): string {
  return `-- Use supabase/schema.sql for the complete production schema.
-- Never make the paid ebooks bucket public.
-- Never grant anonymous product writes or ebook uploads.

-- Safe production invariants:
INSERT INTO storage.buckets (id, name, public)
VALUES ('ebooks', 'ebooks', false)
ON CONFLICT (id) DO UPDATE SET public = false;

INSERT INTO storage.buckets (id, name, public)
VALUES ('covers', 'covers', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- public.products must use the admin-only write policy from supabase/schema.sql.
-- Paid files must be uploaded to the private ebooks bucket at:
-- private-ebooks/{bookId}/{bookId}.{zip|pdf|epub|mobi}
-- Never add a public SELECT policy for bucket_id = 'ebooks'.

-- Analytics and Razorpay event tables are created by:
-- supabase/migrations/20261209_analytics_and_payment_events.sql
`
}
