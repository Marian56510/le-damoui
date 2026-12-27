import 'server-only'
import type { BookProps } from '@/components/booking-form'
import { getSettings } from './settings'
import { sql } from './db'
import type { Lang } from './types'
export async function bookProps(lang: Lang): Promise<BookProps> {
  const s = await getSettings(), r = s.reservations
  const closures = await sql<{ date_from: string; date_to: string }[]>`select date_from::text, date_to::text from closures where date_to >= current_date and scope in ('all','reservations') and time_from is null and time_to is null`
  return { lang, openDays: Object.entries(s.hours.weekly).filter(([, v]) => v.length).map(([k]) => Number(k)), closures: closures.map(c => ({ ...c })), daysAhead: r.daysAhead, max: r.maxOnlineParty, phone: s.restaurant.phone, deposit: r.depositEnabled && process.env.STRIPE_SECRET_KEY ? { from: r.depositFromParty, cents: r.depositCentsPerGuest } : null }
}
