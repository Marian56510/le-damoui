import { after } from 'next/server'
import { z } from 'zod'
import { handler, json } from '@/lib/http'
import { book } from '@/lib/booking'
import { clientIp, rateLimit, sameOrigin } from '@/lib/auth'
import { resaMail } from '@/lib/notify'
import { payDeposit } from '@/lib/stripe'
import { getSettings } from '@/lib/settings'
import { AppError } from '@/lib/db'
const S = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^\d{2}:\d{2}$/), party: z.number().int().min(1).max(50), name: z.string().trim().min(2, 'Indiquez votre nom.').max(100), phone: z.string().trim().min(8, 'Indiquez un numéro de téléphone valide.').max(30), email: z.email('Indiquez une adresse e-mail valide.'),
  notes: z.string().max(500).default(''), allergies: z.string().max(300).default(''), high_chairs: z.number().int().min(0).max(5).default(0), area: z.enum(['indoor', 'terrace']).nullable().default(null), occasion: z.string().max(60).default(''), marketing: z.boolean().default(false), locale: z.enum(['fr', 'en']).default('fr'), idempotency_key: z.string().min(16).max(80), website: z.string().max(0).optional(),
})
export const POST = handler(async (r: Request) => {
  await sameOrigin(); await rateLimit('resa:' + await clientIp(), 12, 3600)
  const i = S.parse(await r.json()), s = await getSettings()
  if (i.party > s.reservations.maxOnlineParty) throw new AppError('Pour un groupe, envoyez-nous une demande : nous vous rappelons.', 400, 'party')
  const { resa, duplicate } = await book({ ...i, source: 'web' })
  if (resa.status === 'awaiting_deposit') return json({ token: resa.token, pay: await payDeposit(resa) })
  if (!duplicate) after(() => resaMail(resa, 'confirmed'))
  return json({ token: resa.token })
})
