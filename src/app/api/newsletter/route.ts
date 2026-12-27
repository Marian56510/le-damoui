import { z } from 'zod'
import { handler, json, siteUrl } from '@/lib/http'
import { sql } from '@/lib/db'
import { clientIp, rateLimit, sameOrigin } from '@/lib/auth'
import { token } from '@/lib/booking'
export const POST = handler(async (r: Request) => {
  await sameOrigin(); await rateLimit('news:' + await clientIp(), 6, 3600)
  const { email } = z.object({ email: z.email('Indiquez une adresse e-mail valide.'), consent: z.literal(true, 'Votre accord est nécessaire.') }).parse(await r.json())
  await sql`insert into newsletter (email, token) values (${email.toLowerCase()}, ${token()}) on conflict do nothing`; return json({ ok: true })
})
/** Désinscription en un clic depuis un e-mail. */
export const GET = handler(async (r: Request) => { const t = new URL(r.url).searchParams.get('token') || ''; const d = await sql`delete from newsletter where token = ${t} returning email`; if (d[0]) await sql`update customers set marketing_consent = false where email = ${d[0].email}`; return Response.redirect(siteUrl() + '/?desinscrit=1') })
