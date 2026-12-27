import { handler, json } from '@/lib/http'
import { availability } from '@/lib/booking'
import { z } from 'zod'
export const GET = handler(async (r: Request) => {
  const p = new URL(r.url).searchParams
  const q = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), party: z.coerce.number().int().min(1).max(200), exclude: z.string().max(80).optional() }).parse(Object.fromEntries(p))
  let exclude: string | undefined
  if (q.exclude) { const { sql } = await import('@/lib/db'); exclude = (await sql`select id from reservations where token = ${q.exclude}`)[0]?.id }
  return json(await availability(q.date, q.party, { exclude }))
})
