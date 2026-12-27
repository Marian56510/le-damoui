import 'server-only'
import { sql, tx, AppError, type Db } from './db'
import { getSettings } from './settings'
import { getMenu } from './menu'
import { closuresOn, isClosed, servicesOn, token, upsertCustomer } from './booking'
import { addDays, at, hhmm, mins, today } from './time'
import type { Settings } from './types'

export const onlineReady = () => !!process.env.STRIPE_SECRET_KEY
export const collectOpen = (s: Settings) => s.collect.enabled && !s.collect.paused && s.collect.mode !== 'suspended'
export type CollectSlot = { at: string; day: string; time: string; left: number }

export async function collectSlots(db: Db = sql, given?: Settings): Promise<CollectSlot[]> {
  const s = given ?? await getSettings(db), c = s.collect
  if (!collectOpen(s)) return []
  const mode = c.modes[c.mode], out: CollectSlot[] = [], t0 = today(), min = Date.now() + mode.prep * 6e4
  const taken = await db`select slot_at, count(*)::int n from orders where slot_at >= ${at(t0, '00:00')} and slot_at < ${at(addDays(t0, c.daysAhead + 1), '00:00')} and status <> 'cancelled' and (status <> 'pending_payment' or created_at > now() - interval '35 minutes') group by 1`
  const map = new Map(taken.map(r => [+r.slot_at, r.n as number]))
  const days = Array.from({ length: c.daysAhead + 1 }, (_, i) => addDays(t0, i))
  const cls: Awaited<ReturnType<typeof closuresOn>>[] = []
  for (const d of days) cls.push(await closuresOn(db, d, 'collect'))
  days.forEach((day, i) => {
    for (const sv of servicesOn(s, day)) for (let m = mins(sv.open); m <= mins(sv.last); m += c.slotMinutes) {
      const d = at(day, hhmm(m))
      if (+d < min || isClosed(cls[i], m)) continue
      const left = mode.perSlot - (map.get(+d) ?? 0)
      if (left > 0) out.push({ at: d.toISOString(), day, time: hhmm(m), left })
    }
  })
  return out
}

export type CartLine = { product_id: number; qty: number; option_ids: number[]; note?: string }
export type OrderInput = { lines: CartLine[]; slot: string | null; name: string; phone: string; email: string; notes?: string; allergies?: string; payment: 'online' | 'onsite'; promo?: string; locale: 'fr' | 'en'; marketing?: boolean; idempotency_key: string }

export async function price(db: Db, s: Settings, lines: CartLine[], promoCode?: string, locale = 'fr') {
  const { products } = await getMenu({}, db), mode = s.collect.modes[s.collect.mode]
  const items = lines.map(l => {
    const p = products.find(x => x.id === l.product_id)
    if (!p || !p.takeaway || !p.available || (mode.hideHeavy && p.heavy)) throw new AppError(`« ${p ? (locale === 'en' && p.name_en) || p.name_fr : 'Un produit'} » n’est plus disponible. Retirez-le du panier pour continuer.`, 409, 'unavailable')
    const chosen: string[] = []; let unit = p.price_cents
    const all = new Set(p.groups.flatMap(g => g.options.map(o => o.id)))
    if (l.option_ids.some(id => !all.has(id)) || new Set(l.option_ids).size !== l.option_ids.length) throw new AppError('Option inconnue.', 400)
    for (const g of p.groups) {
      const sel = g.options.filter(o => l.option_ids.includes(o.id))
      if (sel.length < g.min || sel.length > g.max) throw new AppError(`Choisissez « ${g.name_fr} » pour ${p.name_fr}.`, 400, 'options')
      for (const o of sel) { if (!o.available) throw new AppError(`« ${o.name_fr} » n’est plus disponible.`, 409, 'unavailable'); unit += o.price_cents; chosen.push(o.name_fr) }
    }
    return { product_id: p.id, name: p.name_fr, qty: l.qty, unit_cents: unit, options: chosen, note: l.note ?? '' }
  })
  const subtotal = items.reduce((n, i) => n + i.unit_cents * i.qty, 0)
  let discount = 0, promo: { id: number; code: string } | null = null
  if (promoCode) {
    const [p] = await db`select * from promos where code = ${promoCode.trim().toUpperCase()} and active and (starts_on is null or starts_on <= ${today()}) and (ends_on is null or ends_on >= ${today()}) and (max_uses is null or uses < max_uses)`
    if (!p) throw new AppError('Ce code promotionnel n’est pas valable.', 400, 'promo')
    if (subtotal < p.min_cents) throw new AppError(`Ce code s’applique dès ${(p.min_cents / 100).toFixed(2).replace('.', ',')} €.`, 400, 'promo')
    discount = Math.min(subtotal, p.kind === 'percent' ? Math.round(subtotal * Math.min(p.value, 100) / 100) : p.value); promo = { id: p.id, code: p.code }
  }
  return { items, subtotal, discount, total: subtotal - discount, promo }
}

export async function createOrder(input: OrderInput) {
  return tx(async db => {
    // Un seul verrou pour les commandes : capacité des créneaux et anti-doublon restent exacts.
    await db`select pg_advisory_xact_lock(hashtext('orders'))`
    const [dup] = await db`select * from orders where idempotency_key = ${input.idempotency_key}`
    if (dup) return { order: dup, duplicate: true }
    const s = await getSettings(db)
    if (!collectOpen(s)) throw new AppError('Les commandes en ligne sont momentanément suspendues.', 409, 'closed')
    if (input.payment === 'online' && !(s.collect.onlinePayment && onlineReady())) throw new AppError('Le paiement en ligne n’est pas disponible.', 400)
    if (input.payment === 'onsite' && !s.collect.onsitePayment) throw new AppError('Le paiement sur place n’est pas proposé.', 400)
    const p = await price(db, s, input.lines, input.promo, input.locale)
    if (p.subtotal < s.collect.minOrderCents) throw new AppError(`Le minimum de commande est de ${(s.collect.minOrderCents / 100).toFixed(2).replace('.', ',')} €.`, 400, 'minimum')
    const slots = await collectSlots(db, s)
    const slot = input.slot ? slots.find(x => +new Date(x.at) === +new Date(input.slot!)) : slots.find(x => x.day === today())
    if (!slot) throw new AppError('Ce créneau de retrait est complet. Choisissez une autre heure.', 409, 'slot_taken')
    // Une commande intégralement remisée n'a rien à encaisser en ligne.
    const online = input.payment === 'online' && p.total > 0
    const customer = await upsertCustomer(db, { name: input.name, phone: input.phone, email: input.email, marketing: input.marketing })
    const [order] = await db`insert into orders ${db({
      token: token(), status: online ? 'pending_payment' : 'new', received_at: online ? null : new Date(), name: input.name, phone: input.phone, email: input.email.toLowerCase(), notes: input.notes ?? '', allergies: input.allergies ?? '',
      slot_at: new Date(slot.at), asap: !input.slot, subtotal_cents: p.subtotal, discount_cents: p.discount, total_cents: p.total, promo_code: p.promo?.code ?? null, payment_method: online ? 'online' : 'onsite', idempotency_key: input.idempotency_key, locale: input.locale, customer_id: customer,
    })} returning *`
    for (const i of p.items) await db`insert into order_items (order_id, product_id, name, qty, unit_cents, options, note) values (${order.id}, ${i.product_id}, ${i.name}, ${i.qty}, ${i.unit_cents}, ${db.json(i.options)}, ${i.note})`
    if (p.promo) await db`update promos set uses = uses + 1 where id = ${p.promo.id}`
    return { order, duplicate: false }
  })
}

/** Passage en « payée », rejouable sans effet : utilisé par le webhook Stripe. */
export async function markOrderPaid(sessionId: string, intent: string | null) {
  const [o] = await sql`update orders set payment_status = 'paid', stripe_payment_intent = ${intent}, status = case when status = 'pending_payment' then 'new' else status end, received_at = coalesce(received_at, now())
    where stripe_session_id = ${sessionId} and payment_status = 'unpaid' returning *`
  return o
}
