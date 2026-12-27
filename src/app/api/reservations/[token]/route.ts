import { after } from 'next/server'
import { z } from 'zod'
import { handler, json } from '@/lib/http'
import { sql, tx, AppError } from '@/lib/db'
import { changeResa, release } from '@/lib/booking'
import { clientIp, rateLimit, sameOrigin } from '@/lib/auth'
import { resaMail } from '@/lib/notify'
type C = { params: Promise<{ token: string }> }
const S = z.discriminatedUnion('action', [z.object({ action: z.literal('cancel') }), z.object({ action: z.literal('change'), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^\d{2}:\d{2}$/), party: z.number().int().min(1).max(50), area: z.enum(['indoor', 'terrace']).nullable() })])
export const POST = handler(async (r: Request, c: C) => {
  await sameOrigin(); await rateLimit('resa-edit:' + await clientIp(), 30, 3600)
  const { token } = await c.params, i = S.parse(await r.json())
  const [cur] = await sql`select id, starts_at from reservations where token = ${token}`
  if (!cur) throw new AppError('Réservation introuvable.', 404)
  if (+cur.starts_at < Date.now()) throw new AppError('L’heure est passée : appelez-nous directement.', 409)
  if (i.action === 'change') { const x = await changeResa(cur.id, i); after(() => resaMail(x, 'changed')); return json({ ok: true }) }
  const x = await tx(async db => { const [n] = await db`update reservations set status = 'cancelled', cancelled_at = now() where id = ${cur.id} and status in ('confirmed','awaiting_deposit') returning *`; if (n) await release(db, cur.id); return n })
  if (x) after(() => resaMail(x, 'cancelled'))
  return json({ ok: true })
})
