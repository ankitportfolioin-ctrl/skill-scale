-- ==============================================================================
-- SkillScale / Project Nexa Complete Supabase SQL Schema & Policies
-- Run this entire script in your Supabase SQL Editor.
-- It is completely idempotent (safe to re-run multiple times).
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 2. TABLES DEFINITION
-- ==============================================================================

-- PROFILES: synced from auth.users via trigger
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  provider TEXT DEFAULT 'password',
  role TEXT DEFAULT 'customer',
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ADMINS: designates verified admin accounts
CREATE TABLE IF NOT EXISTS public.admins (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  role TEXT DEFAULT 'admin',
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- PRODUCTS: digital ebooks, guides, and developer kits
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  creator TEXT DEFAULT 'SkillScale Studio',
  category TEXT DEFAULT 'Guides',
  short_description TEXT DEFAULT '',
  description TEXT DEFAULT '',
  price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  compare_at_price NUMERIC(10,2),
  rating NUMERIC(3,2) DEFAULT 5.0,
  reviews INTEGER DEFAULT 0,
  sales INTEGER DEFAULT 0,
  inventory INTEGER,
  format TEXT DEFAULT 'Digital download',
  image TEXT DEFAULT '/products/design-system.png', -- Supports direct Google Drive links (https://lh3.googleusercontent.com/d/... or drive.google.com/file/d/...), external CDN URLs, or local paths
  image_alt TEXT DEFAULT '',
  badge TEXT DEFAULT '',
  portrait BOOLEAN DEFAULT false,
  featured BOOLEAN DEFAULT false,
  published BOOLEAN DEFAULT true,
  license TEXT DEFAULT 'Personal use',
  requirements TEXT DEFAULT 'None',
  features JSONB DEFAULT '[]'::jsonb,
  file_url TEXT,
  file_size TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ORDERS: customer transactions initiated via Razorpay checkout
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL,
  date TIMESTAMPTZ DEFAULT NOW(),
  total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  status TEXT DEFAULT 'Processing',
  items JSONB DEFAULT '[]'::jsonb,
  customer_email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- For databases created before this column existed (checkout and download access depend on it)
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_email TEXT;

-- PURCHASES: fulfilled entitlements and signed download paths for users
CREATE TABLE IF NOT EXISTS public.purchases (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL,
  title TEXT NOT NULL,
  author TEXT,
  format TEXT,
  download_url TEXT DEFAULT '',
  storage_path TEXT,
  price NUMERIC(10,2) DEFAULT 0.00,
  cover_image TEXT,
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- WISHLIST: user book bookmarks
CREATE TABLE IF NOT EXISTS public.wishlist (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, book_id)
);

-- CMS DOCUMENTS: published and draft landing page storefront content
CREATE TABLE IF NOT EXISTS public.cms_documents (
  id TEXT PRIMARY KEY,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  published_at TIMESTAMPTZ
);

-- CMS REVISIONS: version history of published content
CREATE TABLE IF NOT EXISTS public.cms_revisions (
  id TEXT PRIMARY KEY,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 3. INDEXES FOR PERFORMANCE
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_published ON public.products(published);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_user_id ON public.purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_user_id ON public.wishlist(user_id);
CREATE INDEX IF NOT EXISTS idx_cms_revisions_created_at ON public.cms_revisions(created_at DESC);

-- ==============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_revisions ENABLE ROW LEVEL SECURITY;

-- Helper function: check if currently authenticated user is an active admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins
    WHERE id = auth.uid() AND enabled = true
  );
$$;

-- PROFILES POLICIES
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users and trigger can insert profiles" ON public.profiles;
CREATE POLICY "Users and trigger can insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- A signed-in user must never be able to make themselves an admin by editing their own profile
-- row. Only an admin (or a trusted server context with no end-user session) may change `role`.
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'customer';
    ELSIF NEW.role IS DISTINCT FROM OLD.role THEN
      NEW.role := OLD.role;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_role_trg ON public.profiles;
CREATE TRIGGER protect_profile_role_trg
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

-- ADMINS POLICIES
DROP POLICY IF EXISTS "Users can check their own admin status" ON public.admins;
CREATE POLICY "Users can check their own admin status"
  ON public.admins FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage admins" ON public.admins;
CREATE POLICY "Admins can manage admins"
  ON public.admins FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- PRODUCTS POLICIES
DROP POLICY IF EXISTS "Public can view published products" ON public.products;
CREATE POLICY "Public can view published products"
  ON public.products FOR SELECT
  USING (published = true OR public.is_admin());

-- Previously "USING (true) WITH CHECK (true)": anyone holding the public anon key could change
-- or delete products. Only admins may write.
DROP POLICY IF EXISTS "Allow product modifications" ON public.products;
DROP POLICY IF EXISTS "Admins manage products" ON public.products;
CREATE POLICY "Admins manage products"
  ON public.products FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ORDERS POLICIES
DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
CREATE POLICY "Users can view their own orders"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Customers may only READ their orders. Orders are created by the checkout API and completed by
-- the Razorpay webhook, both using the service-role key (which bypasses RLS). Letting users write
-- orders would let them invent "Completed" orders for free.
DROP POLICY IF EXISTS "Users can create orders" ON public.orders;
DROP POLICY IF EXISTS "Users and admin can update orders" ON public.orders;
DROP POLICY IF EXISTS "Admins manage orders" ON public.orders;
CREATE POLICY "Admins manage orders"
  ON public.orders FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- PURCHASES POLICIES
DROP POLICY IF EXISTS "Users can view their own purchases" ON public.purchases;
CREATE POLICY "Users can view their own purchases"
  ON public.purchases FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Previously also allowed "auth.uid() IS NULL", which every unauthenticated request satisfies, so
-- anyone could grant themselves purchases. The webhook uses the service role and does not need it.
DROP POLICY IF EXISTS "Admins and service role can manage purchases" ON public.purchases;
DROP POLICY IF EXISTS "Admins manage purchases" ON public.purchases;
CREATE POLICY "Admins manage purchases"
  ON public.purchases FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- WISHLIST POLICIES
DROP POLICY IF EXISTS "Users can view their own wishlist" ON public.wishlist;
CREATE POLICY "Users can view their own wishlist"
  ON public.wishlist FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add to wishlist" ON public.wishlist;
CREATE POLICY "Users can add to wishlist"
  ON public.wishlist FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove from wishlist" ON public.wishlist;
CREATE POLICY "Users can remove from wishlist"
  ON public.wishlist FOR DELETE
  USING (auth.uid() = user_id);

-- CMS DOCUMENTS POLICIES
DROP POLICY IF EXISTS "Public can view cms documents" ON public.cms_documents;
CREATE POLICY "Public can view cms documents"
  ON public.cms_documents FOR SELECT
  USING (id = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins can modify cms documents" ON public.cms_documents;
CREATE POLICY "Admins can modify cms documents"
  ON public.cms_documents FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- CMS REVISIONS POLICIES
DROP POLICY IF EXISTS "Public can view cms revisions" ON public.cms_revisions;
CREATE POLICY "Public can view cms revisions"
  ON public.cms_revisions FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert cms revisions" ON public.cms_revisions;
CREATE POLICY "Admins can insert cms revisions"
  ON public.cms_revisions FOR INSERT
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 5. REALTIME REPLICATION
-- ==============================================================================
-- Enable Realtime broadcasting on tables that use live subscriptions
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.cms_documents;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
END $$;

-- ==============================================================================
-- 6. GOTRUE USER SIGNUP TRIGGER (handle_new_user)
-- Fixed GoTrue column names:
--   new.raw_app_meta_data  (not app_metadata)
--   new.raw_user_meta_data (not user_metadata)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  user_name text;
  user_avatar text;
  user_provider text;
BEGIN
  user_name := coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name',
                        split_part(new.email, '@', 1), 'Reader');
  user_avatar := coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', null);
  user_provider := coalesce(new.raw_app_meta_data->>'provider', 'password');

  -- Every new signup is a customer. Admins are added by hand to public.admins (never automatically).
  INSERT INTO public.profiles (id, email, name, avatar_url, provider, role, joined_at, updated_at)
  VALUES (new.id, coalesce(new.email, ''), user_name, user_avatar, user_provider, 'customer',
          coalesce(new.created_at, now()), now())
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = coalesce(EXCLUDED.name, public.profiles.name),
    avatar_url = coalesce(EXCLUDED.avatar_url, public.profiles.avatar_url),
    provider = coalesce(EXCLUDED.provider, public.profiles.provider),
    updated_at = now();
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'handle_new_user trigger error: %', SQLERRM;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 7. STORAGE BUCKET CONFIGURATION
-- ==============================================================================
-- PAID FILES: private bucket. Nothing here is readable by URL; downloads happen only through
-- short-lived signed URLs created server-side after payment is verified.
-- (A bucket marked public serves EVERY object in it to anyone who knows the path, regardless of
-- any policy, so paid files must never share a bucket with public images.)
INSERT INTO storage.buckets (id, name, public)
VALUES ('ebooks', 'ebooks', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- COVER IMAGES: public bucket, writable by admins only.
INSERT INTO storage.buckets (id, name, public)
VALUES ('covers', 'covers', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public access to ebooks bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow file uploads to ebooks bucket" ON storage.objects;
DROP POLICY IF EXISTS "Admins manage ebooks bucket" ON storage.objects;
CREATE POLICY "Admins manage ebooks bucket"
  ON storage.objects FOR ALL
  USING (bucket_id = 'ebooks' AND public.is_admin())
  WITH CHECK (bucket_id = 'ebooks' AND public.is_admin());

DROP POLICY IF EXISTS "Public can read covers" ON storage.objects;
CREATE POLICY "Public can read covers"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'covers');

DROP POLICY IF EXISTS "Admins manage covers" ON storage.objects;
CREATE POLICY "Admins manage covers"
  ON storage.objects FOR ALL
  USING (bucket_id = 'covers' AND public.is_admin())
  WITH CHECK (bucket_id = 'covers' AND public.is_admin());


-- ==============================================================================
-- 8. JOURNAL (BLOG) ARTICLES: public can read published rows; only admins write
-- ==============================================================================
ALTER TABLE IF EXISTS public.journal_articles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS journal_public_read ON public.journal_articles;
DROP POLICY IF EXISTS journal_admin_write ON public.journal_articles;
CREATE POLICY journal_public_read ON public.journal_articles
  FOR SELECT USING (published = true OR public.is_admin());
CREATE POLICY journal_admin_write ON public.journal_articles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ==============================================================================
-- 9. ANALYTICS AND PAYMENT EVENT LEDGERS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_name TEXT NOT NULL CHECK (event_name IN (
    'product_view', 'add_to_cart', 'checkout_start', 'payment_attempt',
    'payment_verified', 'purchase_completed', 'download_start',
    'download_success', 'download_failure'
  )),
  anonymous_id TEXT,
  session_id TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  product_id TEXT,
  order_id TEXT,
  purchase_id TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_name_time
  ON public.analytics_events(event_name, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_product_time
  ON public.analytics_events(product_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_order
  ON public.analytics_events(order_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user
  ON public.analytics_events(user_id);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Visitors can record analytics events" ON public.analytics_events;
CREATE POLICY "Visitors can record analytics events"
  ON public.analytics_events FOR INSERT
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can read analytics events" ON public.analytics_events;
CREATE POLICY "Admins can read analytics events"
  ON public.analytics_events FOR SELECT
  USING (public.is_admin());

CREATE TABLE IF NOT EXISTS public.razorpay_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  payment_id TEXT,
  order_id TEXT,
  amount NUMERIC(10,2),
  currency TEXT,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'processed', 'failed')),
  occurred_at TIMESTAMPTZ,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_razorpay_events_order
  ON public.razorpay_events(order_id);
CREATE INDEX IF NOT EXISTS idx_razorpay_events_type_time
  ON public.razorpay_events(event_type, created_at DESC);

ALTER TABLE public.razorpay_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read Razorpay events" ON public.razorpay_events;
CREATE POLICY "Admins can read Razorpay events"
  ON public.razorpay_events FOR SELECT
  USING (public.is_admin());
