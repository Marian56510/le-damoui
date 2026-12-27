import 'server-only'
import Stripe from 'stripe'
import { sql, AppError } from './db'
import { siteUrl } from './http'
let s: Stripe | null = null
export function stripe() { if (!process.env.STRIPE_SECRET_KEY) throw new AppError('Stripe n’est pas configuré.', 503); return (s ??= new Stripe(process.env.STRIPE_SECRET_KEY)) }
type Row = Record<string, any> // eslint-disable-line
const base = (l: string) => siteUrl() + (l === 'en' ? '/en' : '')

export async function payOrder(o: Row): Promise<string> {
  if (o.stripe_session_id) { const x = await stripe().checkout.sessions.retrieve(o.stripe_session_id); if (x.url) return x.url }
  const url = `${base(o.locale)}/commande/${o.token}`
  const x = await stripe().checkout.sessions.create({
    mode: 'payment', locale: o.locale, customer_email: o.email || undefined, expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: o.total_cents, product_data: { name: `Commande n° ${o.number} — Dam'Oui` } } }],
    metadata: { kind: 'order', id: o.id }, success_url: url + '?paiement=ok', cancel_url: url + '?paiement=annule',
  }, { idempotencyKey: 'order-' + o.id })
  await sql`update orders set stripe_session_id = ${x.id} where id = ${o.id}`
  return x.url!
}
export async function payDeposit(r: Row): Promise<string> {
  const url = `${base(r.locale)}/reservation/${r.token}`
  const x = await stripe().checkout.sessions.create({
    mode: 'payment', locale: r.locale, customer_email: r.email || undefined, expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: r.deposit_cents, product_data: { name: `Acompte — réservation ${r.ref}` } } }],
    metadata: { kind: 'deposit', id: r.id }, success_url: url, cancel_url: url,
  }, { idempotencyKey: 'deposit-' + r.id })
  await sql`update reservations set stripe_session_id = ${x.id} where id = ${r.id}`
  return x.url!
}
export const refund = (intent: string, amount: number, key: string) => stripe().refunds.create({ payment_intent: intent, amount }, { idempotencyKey: key })
