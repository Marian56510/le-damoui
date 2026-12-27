import { after } from 'next/server'
import { z } from 'zod'
import { handler, json } from '@/lib/http'
import { sql } from '@/lib/db'
import { createOrder, price } from '@/lib/collect'
import { getSettings } from '@/lib/settings'
import { clientIp, rateLimit, sameOrigin } from '@/lib/auth'
import { orderMail } from '@/lib/notify'
import { payOrder } from '@/lib/stripe'
const lines = z.array(z.object({ product_id: z.number().int(), qty: z.number().int().min(1).max(20), option_ids: z.array(z.number().int()).max(30), note: z.string().max(140).default('') })).min(1, 'Votre panier est vide.').max(40)
const S = z.object({
  lines, slot: z.iso.datetime().nullable(), name: z.string().trim().min(2, 'Indiquez votre nom.').max(100), phone: z.string().trim().min(8, 'Indiquez un numéro de téléphone valide.').max(30), email: z.email('Indiquez une adresse e-mail valide.'), notes: z.string().max(300).default(''), allergies: z.string().max(300).default(''),
  payment: z.enum(['online', 'onsite']), promo: z.string().max(30).optional(), locale: z.enum(['fr', 'en']).default('fr'), marketing: z.boolean().default(false), idempotency_key: z.string().min(16).max(80),
})
export const POST = handler(async (r: Request) => {
  await sameOrigin(); await rateLimit('order:' + await clientIp(), 15, 3600)
  const { order, duplicate } = await createOrder(S.parse(await r.json()))
  if (order.status === 'pending_payment') return json({ token: order.token, pay: await payOrder(order) })
  if (!duplicate) after(() => orderMail(order, 'received'))
  return json({ token: order.token })
})
/** Calcul du panier par le serveur (code promo compris). */
export const PUT = handler(async (r: Request) => {
  await rateLimit('price:' + await clientIp(), 60, 600)
  const i = z.object({ lines, promo: z.string().max(30).optional(), locale: z.enum(['fr', 'en']).default('fr') }).parse(await r.json())
  const p = await price(sql, await getSettings(), i.lines, i.promo, i.locale); return json({ subtotal: p.subtotal, discount: p.discount, total: p.total })
})
