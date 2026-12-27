import { handler, json } from '@/lib/http'
import { sql, AppError } from '@/lib/db'
import { listOrders } from '@/lib/queries'
import { payOrder } from '@/lib/stripe'
type C = { params: Promise<{ token: string }> }
export const GET = handler(async (_r: Request, c: C) => {
  const [o] = await listOrders(sql`where token = ${(await c.params).token}`)
  if (!o) throw new AppError('Commande introuvable.', 404)
  return json({ number: o.number, status: o.status, slot_at: o.slot_at, total_cents: o.total_cents, discount_cents: o.discount_cents, payment_method: o.payment_method, payment_status: o.payment_status, items: o.items, name: o.name })
})
/** Reprendre un paiement interrompu. */
export const POST = handler(async (_r: Request, c: C) => {
  const [o] = await sql`select * from orders where token = ${(await c.params).token} and status = 'pending_payment' and created_at > now() - interval '30 minutes'`
  if (!o) throw new AppError('Ce paiement a expiré. Repassez votre commande.', 409)
  return json({ pay: await payOrder(o) })
})
