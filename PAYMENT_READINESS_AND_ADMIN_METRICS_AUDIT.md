# NextSkills payment readiness and admin metrics audit

**Audit date:** 9 December 2026
**Repository:** `ankitportfolioin-ctrl/skill-scale`, branch `main`
**Production URL:** `https://new-project-canvas.vercel.app`
**Scope:** Razorpay readiness, payment and delivery workflow, required configuration, launch testing, and admin measurement design.

## Payment readiness verdict

The application is **code-ready for a controlled Razorpay test**, but it is **not yet proven ready for real customer payments**. The code contains the main payment controls: server-side product and price lookup, Razorpay order creation, server-side payment-signature verification, a signed webhook, private ebook storage checks, idempotent purchase upserts, and protected download links. A live launch still depends on completing and passing the full test-mode transaction, webhook fulfillment, email delivery, and download checks.

Do not replace the test keys with live keys until the complete test sequence in this report passes. Razorpay’s own integration guidance requires an order to be created server-side, the returned order ID to be passed to Checkout, and the payment signature to be verified on the server before fulfillment. [1]

## What is already implemented

### Checkout and payment verification

`components/checkout/checkout-modal.tsx` collects the buyer email and cart contents, then opens Razorpay Checkout with the server-created order. `app/api/checkout/route.ts` reloads products from Supabase, uses database prices rather than trusting browser prices, rejects preview products, checks that a real downloadable file exists, creates the Razorpay order, and records an order with `Processing` status.

`app/api/verify-payment/route.ts` verifies the Razorpay payment signature with `RAZORPAY_KEY_SECRET`. It issues a signed download token only after the signature is valid. The download screen therefore cannot be authorized by an order ID alone.

### Webhook fulfillment

`app/api/webhooks/razorpay/route.ts` reads the raw request body, validates the `X-Razorpay-Signature` HMAC using `RAZORPAY_WEBHOOK_SECRET`, handles `payment.captured`, resolves or creates the Supabase customer, upserts `purchases`, updates the order to `Completed`, signs private storage URLs, and sends a Resend delivery email when email configuration is present.

The purchase upsert key is `${orderId}_${bookId}`, so repeated deliveries do not create duplicate purchase rows. Razorpay states that webhook deliveries can be retried and duplicated, and recommends signature validation and duplicate handling. [2] The current code is idempotent for purchase rows, but it does not persist or explicitly deduplicate the Razorpay event ID header. That is a reliability improvement for a later approved change, not a reason to run an unapproved modification now.

### File delivery and customer access

Paid files are expected in the private `ebooks` bucket at paths such as `private-ebooks/{bookId}/{bookId}.zip`, `private-ebooks/{bookId}/{bookId}.pdf`, or the equivalent EPUB/MOBI path. `lib/book-files.ts` checks file availability before checkout and lists real files after payment.

`app/api/orders/[orderId]/downloads/route.ts` requires a valid payment token and exposes only files found in private storage. `app/api/orders/[orderId]/download-file/route.ts` performs the final signed-file delivery. Authenticated customers can refresh a seven-day signed link through `app/api/purchases/download/route.ts`, which constrains the purchase query to the current user.

The success and download pages are present. The customer can open `/download/{orderId}?token=...` immediately after payment and can also use the account purchase history after signing in.

## Exact information and configuration required

### Razorpay account

Create or use a Razorpay account for the business and complete the account and KYC process required for live payments. Razorpay says Test Mode can be used during KYC verification, while Live Mode requires KYC completion. [3]

The account owner or an administrator must generate separate credentials for each mode. In Razorpay Dashboard, open **Account & Settings → API Keys** and generate:

- **Test Key ID**, normally beginning with `rzp_test_`.
- **Test Key Secret**.
- **Live Key ID**, normally beginning with `rzp_live_`, only after testing and activation.
- **Live Key Secret**, only after testing and activation.

Razorpay shows the secret only when it is generated, so save it in a password manager or directly in Vercel. Never send it in chat, commit it to GitHub, or expose it in a `NEXT_PUBLIC_` variable. [3] [4]

### Razorpay webhook

After the site has a stable HTTPS URL, create a webhook in the Razorpay Dashboard. Use separate webhook configurations for Test Mode and Live Mode:

- **Test URL:** `https://new-project-canvas.vercel.app/api/webhooks/razorpay`
- **Live URL:** the same path on the final production domain, if the domain changes.
- **Secret:** generate a strong random string and store the exact same value in Razorpay and Vercel as `RAZORPAY_WEBHOOK_SECRET`.
- **Event currently handled by the code:** `payment.captured`.
- **Protocol:** HTTPS on port 443.

Razorpay documents separate Test and Live webhook URLs, requires ports 80 or 443, and recommends a webhook secret, signature verification, and retry-safe handling. [2]

After adding or changing the Vercel variable, redeploy. Environment-variable changes do not alter an already-built deployment.

### Vercel environment variables

Set these variables in the correct Vercel environment. Use Test Mode credentials for the test deployment or production test window. Keep `SUPABASE_SERVICE_ROLE_KEY`, Razorpay secrets, Resend keys, and the webhook secret server-only.

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
RESEND_API_KEY
EMAIL_FROM
NEXT_PUBLIC_APP_URL   # preferred production origin
# or NEXT_PUBLIC_SITE_URL
```

`RAZORPAY_KEY_ID` is returned to the browser by the checkout route, so the current implementation should be reviewed before launch because the code presently treats it as a non-public environment variable even though a Razorpay Checkout key ID is intended to be used by the client. The secret must remain server-only. This is a configuration/documentation observation; no change was made.

`NEXT_PUBLIC_APP_URL` or `NEXT_PUBLIC_SITE_URL` must be the real HTTPS site origin. The webhook uses it to build the download link and the Supabase password-recovery redirect. If neither is set, the code falls back to the Vercel project URL.

### Supabase database and authentication

Run and verify the production `supabase/schema.sql` in the correct Supabase project. Confirm these tables and relationships exist:

- `products` for catalog and server-side price authority.
- `orders` for checkout attempts, customer email, order total, item snapshot, status, timestamps, and user link.
- `purchases` for fulfilled customer entitlements and storage paths.
- `profiles` for customer identity.
- `admins` for admin authorization.
- `wishlist` and CMS tables where used by the storefront.

Confirm the following before payment testing:

1. The `ebooks` storage bucket exists and is **private**.
2. The paid file paths match the exact `private-ebooks/{bookId}/{bookId}.{format}` convention expected by the application.
3. The signed URL operation works through the service-role client.
4. The webhook’s service-role key is the Supabase `service_role` key and is not the anon key.
5. Supabase Authentication Site URL and redirect URLs use the real production domain.
6. The administrator exists in the `admins` table or has the admin role expected by the RLS policies.

### Resend delivery email

The post-purchase email is optional in the current implementation, but it should be enabled before launch because it is the customer’s backup access path. In Resend:

1. Create an API key with the minimum required sending scope.
2. Verify the sending domain.
3. Set `EMAIL_FROM` to an address on that verified domain, such as `orders@yourdomain.com`.
4. Set `RESEND_API_KEY` in Vercel.
5. Test delivery to Gmail or another real mailbox and inspect the links.

If these variables are absent, the webhook still records the purchase and the customer can use the immediate download screen, but no delivery email is sent.

## Test-mode launch sequence

Run these steps in order and keep the Razorpay Dashboard, Vercel logs, Supabase dashboard, and a test inbox available:

1. Use a fresh buyer email address and confirm the Supabase profile trigger creates the profile row.
2. Choose one real ebook with a verified private file in storage.
3. Add it to the cart and start checkout.
4. Confirm `public.orders` receives an order with the expected server-side total and `Processing` status.
5. Complete one Razorpay Test Mode payment using Razorpay’s test credentials.
6. Confirm the browser reaches `/checkout/success` and receives a usable order ID and token.
7. In Razorpay, verify that the test payment is `Captured`.
8. In Razorpay Webhooks, verify the delivery received HTTP 200. A 400 usually indicates a secret or signature mismatch. A 500 indicates fulfillment failure and requires Vercel-log review.
9. In Supabase, confirm the order becomes `Completed` and exactly one purchase row exists for each purchased book.
10. Open the download screen and download every file format that was uploaded.
11. Confirm the Resend email arrives and every link works.
12. Sign in as a different user and attempt to use the first user’s `purchaseId`. The endpoint must return `404 Purchase not found`.
13. Repeat a webhook delivery or use Razorpay’s test delivery tool and confirm purchase rows do not multiply.
14. Test a failed payment, a cancelled checkout, a missing ebook file, an unknown product ID, and a preview/Coming Soon product. None should create a fulfilled purchase.

Only after these tests pass should the Test Mode variables be replaced with Live Mode variables, a separate Live webhook secret be created, and the production deployment be redeployed.

## Current launch blockers and findings

### High — Real payment flow has not been proven end to end

The code path exists, but the audit has not established evidence of a complete Razorpay Test Mode payment through webhook delivery, purchase creation, email delivery, and download. This remains the primary live-launch blocker because it requires Razorpay, Vercel, Supabase Storage, and Resend configuration.

### High — The admin panel has no commerce analytics dashboard

Implemented. The admin Overview now reports completed orders, gross revenue, fulfilled units, paying customers, average order value, recorded refunds, top products, fulfillment exceptions, privacy-minimized event counts, and directional funnel conversion rates. Instagram Insights remain outside this database report.

### High — Do not run the SQL script shown in the Supabase admin helper

Resolved in the application. `components/admin/supabase-manager.tsx` now describes private paid-file storage and cover-only uploads. The reviewed production schema and additive event migration are the database sources of truth.

Run the reviewed production `supabase/schema.sql` only after checking it against the current database. Do not copy the helper’s displayed script into production.

### Medium — Product sales is a manually editable denormalized field

`products.sales` exists and is editable through the product manager. It must not be used as the authoritative total-sales number unless it is maintained by a controlled fulfillment process. Authoritative sales should be calculated from completed orders or fulfilled purchases.

### Medium — Refund and chargeback data is not represented in the application schema

Refund events are now recorded in the application-level `razorpay_events` ledger, including refund amount, payment ID, order ID, currency, status, and timestamps. Chargebacks, disputes, settlement fees, taxes, and other deductions still require a separate approved reconciliation model.

### Medium — Download usage is not recorded

Implemented with privacy-minimized analytics events. The system records download starts, successes, and failures without storing IP addresses or device fingerprints. Format-level and time-to-first-download reporting can be added later if explicitly approved.

### Low — Traffic and social engagement are outside the current database model

Implemented for the application funnel with allowlisted events and UTM fields. Instagram Insights remain a separate source and must be joined through campaign links rather than treated as website sales.

## How admin metrics should be counted

Use completed payment records as the financial source of truth. Do not count a checkout attempt, a browser success page, a `Processing` order, or the editable `products.sales` field as a sale.

### Sales and revenue

- **Completed orders:** count distinct `orders.id` where status is `Completed`.
- **Gross sales:** sum `orders.total` for completed orders in the reporting period.
- **Units sold:** count fulfilled item quantities from the order item snapshot, or count distinct `purchases.id` when each purchase row represents one book entitlement. Document which definition is used.
- **Books sold by title:** group fulfilled order items or purchases by `book_id`.
- **Average order value:** gross completed-order revenue divided by completed-order count.
- **Revenue per customer:** gross revenue divided by distinct paying customers.
- **Net revenue:** gross revenue minus refunds, chargebacks, payment fees, taxes, discounts, and other defined deductions. Razorpay settlement data or a separate approved ledger is required for this figure.
- **Refund rate:** refunded order value divided by gross completed-order value, and refunded orders divided by completed orders. Report both because value and order count tell different stories.

The order snapshot should be used for historical revenue reporting because it records the title and price at checkout. Current product prices should not rewrite old orders.

### Customers and retention

- **Registered customers:** count distinct `profiles.id` or Supabase Auth users with the customer role.
- **Paying customers:** count distinct normalized customer identity among completed orders. Prefer `orders.user_id` after webhook fulfillment; use normalized email only as a fallback.
- **New paying customers:** first completed order date falls inside the reporting period.
- **Repeat customers:** customers with at least two completed orders.
- **Repeat purchase rate:** repeat customers divided by paying customers.
- **Customer lifetime value:** cumulative net revenue per customer, with a stated observation window.
- **Customer activation:** a customer who completes payment and successfully receives at least one entitlement.

Do not publish customer email addresses in reports. Use counts, internal IDs, or masked values.

### Funnel conversion

A useful funnel needs event data that is not currently complete in the schema:

1. Product/detail views.
2. Add-to-cart events.
3. Checkout starts.
4. Razorpay order creations.
5. Payment attempts.
6. Captured payments.
7. Completed orders.
8. Successful download starts.

Calculate each step as a rate against the preceding step. Report both counts and rates. A website analytics tool can provide sessions and page views, while the application database should remain authoritative for orders, purchases, and delivery.

### Product performance

For each book, report completed units, gross revenue, net revenue when available, refund count, average selling price, purchase share, and download rate. Sort by revenue and units separately because a high-price book and a high-volume book answer different business questions.

Treat the editable `products.sales` number as catalog display data until a controlled counter or a query-backed metric is approved and implemented.

### Delivery and engagement

The current system can report purchases and available file formats. It cannot reliably report downloads because download events are not stored. A future approved event model should record an internal event ID, purchase/order ID, book ID, format, timestamp, success/failure, and a privacy-minimized customer reference.

Useful delivery metrics are entitlement success rate, email delivery rate, download-start rate, download failure rate, average time from payment capture to first download, and repeat download rate.

### Traffic and marketing

Use a privacy-reviewed analytics platform for sessions, users, landing pages, referrers, device class, geography, and campaign parameters. Add consistent UTM parameters to Instagram links, for example `utm_source=instagram`, `utm_medium=social`, and a campaign name. Tie a checkout to a campaign only when the attribution method and consent rules have been approved.

### Instagram engagement

Keep Instagram metrics separate from website metrics. Report reach, impressions, profile visits, website link clicks, saves, shares, comments, follows, reel watch time, and completion rate from Instagram Insights. Connect those metrics to website sessions and completed orders through campaign links rather than treating likes or followers as sales.

## Recommended admin reporting phases

### Phase 1: Read-only operational report

Use existing `orders`, `purchases`, `profiles`, and `products` data to show completed orders, gross revenue, units sold, paying customers, average order value, top products, and recent orders. This can be built without changing pricing, checkout, storage, or branding, but it still requires explicit approval because it adds code and queries.

### Phase 2: Reconciliation and delivery report

Add read-only views for payment status, refunds, fulfillment exceptions, email status, and download events after the event model and retention rules are approved. Reconcile Razorpay captured and refunded amounts against application orders.

### Phase 3: Marketing funnel report

Add privacy-reviewed analytics events and UTM attribution for product views, add-to-cart, checkout starts, payment attempts, and successful delivery. Combine those with Instagram Insights and campaign links.

No phase should be implemented until the exact scope, files, tables, risks, tests, and rollback plan are approved.

## Files and services inspected

- `app/api/checkout/route.ts`
- `app/api/verify-payment/route.ts`
- `app/api/webhooks/razorpay/route.ts`
- `app/api/orders/[orderId]/downloads/route.ts`
- `app/api/orders/[orderId]/download-file/route.ts`
- `app/api/purchases/download/route.ts`
- `app/checkout/success/page.tsx`
- `app/download/[orderId]/page.tsx`
- `components/checkout/checkout-modal.tsx`
- `components/auth/account-dashboard-modal.tsx`
- `components/admin/admin-shell.tsx`
- `components/admin/supabase-manager.tsx`
- `lib/order-access.ts`
- `lib/book-files.ts`
- `lib/supabase/products-service.ts`
- `supabase/schema.sql`
- `.env.example`
- `DEPLOYMENT.md`

## References

[1]: https://razorpay.com/docs/us/payments/payment-gateway/web-integration/standard/integration-steps "Razorpay Standard Checkout integration steps"

[2]: https://razorpay.com/docs/us/webhooks "Razorpay webhooks"

[3]: https://razorpay.com/docs/us/payments/quickstart "Razorpay quickstart and activation"

[4]: https://razorpay.com/docs/payments/dashboard/account-settings/api-keys "Razorpay API keys"
