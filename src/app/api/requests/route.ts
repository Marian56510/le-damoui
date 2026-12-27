import { after } from 'next/server'
import { z } from 'zod'
import { handler, json } from '@/lib/http'
import { sql } from '@/lib/db'
import { getSettings } from '@/lib/settings'
import { clientIp, rateLimit, sameOrigin } from '@/lib/auth'
import { email } from '@/lib/notify'
const S = z.object({ kind: z.enum(['group', 'private', 'gift', 'contact']), name: z.string().trim().min(2, 'Indiquez votre nom.').max(100), email: z.email('Indiquez une adresse e-mail valide.'), phone: z.string().trim().max(30).default(''), wanted_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null), party: z.number().int().min(1).max(500).nullable().default(null), message: z.string().max(1500).default('') })
export const POST = handler(async (r: Request) => {
  await sameOrigin(); await rateLimit('req:' + await clientIp(), 6, 3600)
  const i = S.parse(await r.json()); await sql`insert into requests ${sql(i)}`
  after(async () => { const s = await getSettings(); if (!s.demo.enabled) await email(s.restaurant.email, `Nouvelle demande de ${i.name}`, 'request', [`${i.party ?? '?'} personnes, ${i.wanted_date ?? 'date à définir'}`, i.message, `${i.email} ${i.phone}`]) })
  return json({ ok: true })
})
