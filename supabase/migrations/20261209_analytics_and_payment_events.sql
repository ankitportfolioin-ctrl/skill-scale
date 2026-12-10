-- NextSkills analytics and payment-event ledger.
-- Apply only after review and backup in the target Supabase project.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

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
