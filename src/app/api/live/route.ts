import { handler, json } from '@/lib/http'
import { sql } from '@/lib/db'
import { getSettings } from '@/lib/settings'
import { collectOpen, collectSlots } from '@/lib/collect'
/** Disponibilités en direct : plats épuisés, créneaux de retrait, commandes suspendues. */
export const GET = handler(async () => {
  const s = await getSettings(), mode = s.collect.modes[s.collect.mode]
  const [off, opts, slots] = await Promise.all([sql`select id, available from products where not archived and (not available ${mode.hideHeavy ? sql`or heavy` : sql``})`, sql`select id from options where not available`, collectSlots(sql, s)])
  return json({ open: collectOpen(s), paused: s.collect.paused || s.collect.mode === 'suspended', soldOut: off.filter(p => !p.available).map(p => p.id), off: off.map(p => p.id), offOptions: opts.map(o => o.id), slots, prep: mode.prep })
})
