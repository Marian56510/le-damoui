import { after } from 'next/server'
import Stripe from 'stripe'
import { sql } from '@/lib/db'
import { markOrderPaid } from '@/lib/collect'
import { orderMail, resaMail } from '@/lib/notify'
/** Seule source de vérité des paiements : signature vérifiée, événements rejouables. */
export async function POST(r: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) return new Response('Webhook non configuré', { status: 503 })
  let e: Stripe.Event
  try { e = Stripe.webhooks.constructEvent(await r.text(), r.headers.get('stripe-signature') ?? '', secret) } catch { return new Response('Signature invalide', { status: 400 }) }
  const [seen] = await sql`select 1 from stripe_events where id = ${e.id}`
  if (seen) return Response.json({ received: true, duplicate: true })
  if (e.type === 'checkout.session.completed' || e.type === 'checkout.session.async_payment_succeeded') {
    const s = e.data.object, intent = typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id ?? null
    if (s.payment_status === 'paid') {
      if (s.metadata?.kind === 'order') { const o = await markOrderPaid(s.id, intent); if (o) after(() => orderMail(o, 'received')) }
      if (s.metadata?.kind === 'deposit') {
        const [x] = await sql`update reservations set deposit_status = 'paid', stripe_payment_intent = ${intent}, status = case when status = 'awaiting_deposit' then 'confirmed' else status end where stripe_session_id = ${s.id} and deposit_status = 'pending' returning *`
        if (x?.status === 'confirmed') after(() => resaMail(x, 'confirmed'))
      }
    }
  } else if (e.type === 'checkout.session.expired') {
    const s = e.data.object
    await sql`update orders set status = 'cancelled', cancelled_at = now(), cancel_reason = 'Paiement non finalisé' where stripe_session_id = ${s.id} and status = 'pending_payment'`
    await sql`with x as (update reservations set status = 'cancelled', cancelled_at = now() where stripe_session_id = ${s.id} and status = 'awaiting_deposit' returning id) delete from reservation_tables using x where reservation_id = x.id`
  } else if (e.type === 'charge.refunded') {
    const c = e.data.object, intent = typeof c.payment_intent === 'string' ? c.payment_intent : c.payment_intent?.id
    if (intent) await sql`update orders set refunded_cents = ${c.amount_refunded}, payment_status = case when ${c.amount_refunded} >= total_cents then 'refunded' else 'partially_refunded' end where stripe_payment_intent = ${intent}`
  }
  await sql`insert into stripe_events (id, type) values (${e.id}, ${e.type}) on conflict do nothing`
  return Response.json({ received: true })
}
