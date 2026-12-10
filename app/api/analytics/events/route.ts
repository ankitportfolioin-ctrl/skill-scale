import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase-server'
import { isAnalyticsEventName } from '@/lib/analytics'

const MAX_TEXT = 160
const MAX_METADATA_KEYS = 12

function text(value: unknown) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, MAX_TEXT) : null
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    if (!isAnalyticsEventName(body?.eventName)) {
      return NextResponse.json({ error: 'Unsupported analytics event.' }, { status: 400 })
    }

    const client = getSupabaseServer(req)
    const { data: authData } = await client.auth.getUser()
    const userId = authData.user?.id || null
    const requestedUserId = text(body?.userId)
    if (requestedUserId && requestedUserId !== userId) {
      return NextResponse.json({ error: 'Invalid analytics identity.' }, { status: 403 })
    }

    const rawMetadata = body?.metadata && typeof body.metadata === 'object' ? body.metadata : {}
    const metadata = Object.fromEntries(
      Object.entries(rawMetadata)
        .slice(0, MAX_METADATA_KEYS)
        .filter(([key, value]) => /^[a-zA-Z0-9_-]{1,40}$/.test(key) && (['string', 'number', 'boolean'].includes(typeof value) || value === null))
        .map(([key, value]) => [key, typeof value === 'string' ? value.slice(0, MAX_TEXT) : value]),
    )

    const { error } = await client.from('analytics_events').insert({
      event_name: body.eventName,
      anonymous_id: text(body?.anonymousId),
      session_id: text(body?.sessionId),
      user_id: userId,
      product_id: text(body?.productId),
      order_id: text(body?.orderId),
      purchase_id: text(body?.purchaseId),
      utm_source: text(body?.utmSource),
      utm_medium: text(body?.utmMedium),
      utm_campaign: text(body?.utmCampaign),
      metadata,
    })

    if (error) {
      console.error('[analytics] event insert failed:', error.message)
      return NextResponse.json({ error: 'Analytics event could not be recorded.' }, { status: 500 })
    }

    return NextResponse.json({ recorded: true })
  } catch (error) {
    console.error('[analytics] invalid event request:', error)
    return NextResponse.json({ error: 'Analytics event could not be recorded.' }, { status: 400 })
  }
}
