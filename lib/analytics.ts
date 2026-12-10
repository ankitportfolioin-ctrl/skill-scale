export const ANALYTICS_EVENT_NAMES = [
  'product_view',
  'add_to_cart',
  'checkout_start',
  'payment_attempt',
  'payment_verified',
  'purchase_completed',
  'download_start',
  'download_success',
  'download_failure',
] as const

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number]

export interface AnalyticsEventInput {
  eventName: AnalyticsEventName
  anonymousId?: string
  sessionId?: string
  productId?: string
  orderId?: string
  purchaseId?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  metadata?: Record<string, string | number | boolean | null>
}

export function isAnalyticsEventName(value: unknown): value is AnalyticsEventName {
  return typeof value === 'string' && (ANALYTICS_EVENT_NAMES as readonly string[]).includes(value)
}

export function browserAnalyticsIdentity() {
  if (typeof window === 'undefined') return { anonymousId: undefined, sessionId: undefined }

  const storage = window.localStorage
  const sessionStorage = window.sessionStorage
  const anonymousKey = 'nextskills_analytics_anonymous_id'
  const sessionKey = 'nextskills_analytics_session_id'
  const createId = () => `${crypto.randomUUID()}`

  let anonymousId = storage.getItem(anonymousKey)
  if (!anonymousId) {
    anonymousId = createId()
    storage.setItem(anonymousKey, anonymousId)
  }

  let sessionId = sessionStorage.getItem(sessionKey)
  if (!sessionId) {
    sessionId = createId()
    sessionStorage.setItem(sessionKey, sessionId)
  }

  return { anonymousId, sessionId }
}

export function currentCampaignAttribution() {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  return {
    utmSource: params.get('utm_source') || undefined,
    utmMedium: params.get('utm_medium') || undefined,
    utmCampaign: params.get('utm_campaign') || undefined,
  }
}

export function trackAnalyticsEvent(input: AnalyticsEventInput) {
  if (typeof window === 'undefined') return
  const identity = browserAnalyticsIdentity()
  const attribution = currentCampaignAttribution()
  void fetch('/api/analytics/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify({ ...input, ...identity, ...attribution }),
  }).catch(() => undefined)
}
