import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-server'

function configured(name: string) {
  return Boolean(process.env[name]?.trim())
}

function looksLikeRazorpayKey(value: string | undefined) {
  return Boolean(value && /^(rzp_test_|rzp_live_)[A-Za-z0-9]+$/.test(value))
}

export async function GET(req: NextRequest) {
  const { user } = await requireAdmin(req)
  if (!user) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL
  const checks = {
    supabaseUrl: configured('NEXT_PUBLIC_SUPABASE_URL'),
    supabaseAnonKey: configured('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    supabaseServiceRoleKey: configured('SUPABASE_SERVICE_ROLE_KEY'),
    razorpayKeyId: configured('RAZORPAY_KEY_ID'),
    razorpayKeyIdFormat: looksLikeRazorpayKey(process.env.RAZORPAY_KEY_ID),
    razorpayKeySecret: configured('RAZORPAY_KEY_SECRET'),
    razorpayWebhookSecret: configured('RAZORPAY_WEBHOOK_SECRET'),
    resendApiKey: configured('RESEND_API_KEY'),
    emailFrom: configured('EMAIL_FROM'),
    appUrl: configured('NEXT_PUBLIC_APP_URL') || configured('NEXT_PUBLIC_SITE_URL'),
    appUrlHttps: Boolean(appUrl && /^https:\/\//i.test(appUrl)),
  }

  const required = [
    checks.supabaseUrl,
    checks.supabaseAnonKey,
    checks.supabaseServiceRoleKey,
    checks.razorpayKeyId,
    checks.razorpayKeySecret,
    checks.razorpayWebhookSecret,
    checks.appUrl,
    checks.appUrlHttps,
  ]

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    readyForTestPayment: required.every(Boolean),
    emailDeliveryConfigured: checks.resendApiKey && checks.emailFrom,
    checks,
  })
}
