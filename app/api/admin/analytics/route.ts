import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

const REPORT_LIMIT = 10000

export async function GET(req: NextRequest) {
  const { user } = await requireAdmin(req)
  if (!user) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })

  try {
    const db = getSupabaseAdmin()
    const [{ data: orders, error: ordersError }, { data: purchases, error: purchasesError }, { data: profiles, error: profilesError }, { data: products, error: productsError }, { data: events, error: eventsError }, { data: analyticsEvents, error: analyticsError }] = await Promise.all([
      db.from('orders').select('id,total,status,user_id,customer_email,date,items').order('date', { ascending: false }).limit(REPORT_LIMIT),
      db.from('purchases').select('id,book_id,title,price,user_id,purchased_at,storage_path').order('purchased_at', { ascending: false }).limit(REPORT_LIMIT),
      db.from('profiles').select('id,role').limit(REPORT_LIMIT),
      db.from('products').select('id,title,price').limit(REPORT_LIMIT),
      db.from('razorpay_events').select('event_type,amount,currency,status,order_id,created_at').order('created_at', { ascending: false }).limit(REPORT_LIMIT),
      db.from('analytics_events').select('event_name,occurred_at').order('occurred_at', { ascending: false }).limit(REPORT_LIMIT),
    ])

    const error = ordersError || purchasesError || profilesError || productsError || eventsError || analyticsError
    if (error) {
      console.error('[admin-analytics] query failed:', error.message)
      return NextResponse.json({ error: 'Analytics could not be loaded.' }, { status: 500 })
    }

    const completedOrders = (orders || []).filter((order) => order.status === 'Completed')
    const grossRevenue = completedOrders.reduce((sum, order) => sum + Number(order.total || 0), 0)
    // Purchase rows are created only by successful webhook fulfillment, so they are the
    // authoritative fulfilled-unit source and do not need composite-id parsing.
    const fulfilledPurchases = purchases || []
    const payingCustomerIds = new Set(
      completedOrders.map((order) => order.user_id || String(order.customer_email || '').trim().toLowerCase()).filter(Boolean),
    )
    const productCounts = new Map<string, { title: string; units: number; revenue: number }>()
    for (const purchase of fulfilledPurchases) {
      const current = productCounts.get(purchase.book_id) || { title: purchase.title, units: 0, revenue: 0 }
      current.units += 1
      current.revenue += Number(purchase.price || 0)
      productCounts.set(purchase.book_id, current)
    }

    const refunds = (events || []).filter((event) => event.event_type === 'payment.refunded')
    const refundValue = refunds.reduce((sum, event) => sum + Number(event.amount || 0), 0)
    const eventCounts = (analyticsEvents || []).reduce<Record<string, number>>((counts, event) => {
      counts[event.event_name] = (counts[event.event_name] || 0) + 1
      return counts
    }, {})
    const eventCount = (name: string) => eventCounts[name] || 0
    const conversionRate = (from: number, to: number) => from > 0 ? Number(((to / from) * 100).toFixed(1)) : 0
    const funnel = {
      productViews: eventCount('product_view'),
      addToCart: eventCount('add_to_cart'),
      checkoutStarts: eventCount('checkout_start'),
      paymentAttempts: eventCount('payment_attempt'),
      paymentVerified: eventCount('payment_verified'),
      completedPurchases: eventCount('purchase_completed'),
      downloadStarts: eventCount('download_start'),
      downloadSuccesses: eventCount('download_success'),
      downloadFailures: eventCount('download_failure'),
      viewToCartRate: conversionRate(eventCount('product_view'), eventCount('add_to_cart')),
      cartToCheckoutRate: conversionRate(eventCount('add_to_cart'), eventCount('checkout_start')),
      checkoutToPaymentRate: conversionRate(eventCount('checkout_start'), eventCount('payment_attempt')),
      paymentToPurchaseRate: conversionRate(eventCount('payment_attempt'), eventCount('purchase_completed')),
      downloadSuccessRate: conversionRate(eventCount('download_start'), eventCount('download_success')),
    }
    const exceptions = (orders || []).filter((order) => order.status === 'Processing').slice(0, 20)
    const topProducts = [...productCounts.entries()]
      .map(([id, value]) => ({ id, ...value }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      totals: {
        completedOrders: completedOrders.length,
        grossRevenue,
        unitsSold: fulfilledPurchases.length,
        payingCustomers: payingCustomerIds.size,
        averageOrderValue: completedOrders.length ? grossRevenue / completedOrders.length : 0,
        refundValue,
        refundCount: refunds.length,
      },
      topProducts,
      recentOrders: (orders || []).slice(0, 10),
      fulfillmentExceptions: exceptions,
      catalogProducts: products?.length || 0,
      registeredCustomers: (profiles || []).filter((profile) => profile.role !== 'admin').length,
      analytics: { eventCounts, funnel },
    })
  } catch (error) {
    console.error('[admin-analytics] unexpected error:', error)
    return NextResponse.json({ error: 'Analytics could not be loaded.' }, { status: 500 })
  }
}
