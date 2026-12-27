import { z } from 'zod'
import { handler, json } from '@/lib/http'
import { sql } from '@/lib/db'
import { clientIp, rateLimit, sameOrigin } from '@/lib/auth'
const S = z.object({ wanted_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), wanted_time: z.string().max(20).default(''), party: z.number().int().min(1).max(200), name: z.string().trim().min(2, 'Indiquez votre nom.').max(100), phone: z.string().trim().min(8, 'Indiquez un numéro de téléphone valide.').max(30), email: z.email().or(z.literal('')).default('') })
export const POST = handler(async (r: Request) => { await sameOrigin(); await rateLimit('wait:' + await clientIp(), 6, 3600); await sql`insert into waitlist ${sql(S.parse(await r.json()))}`; return json({ ok: true }) })
