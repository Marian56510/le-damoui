import { RoomPage } from '@/components/page-head'
import { notFound } from 'next/navigation'
import { sql } from '@/lib/db'
import type { Lang } from '@/lib/types'
import { bookProps } from '@/lib/book-props'
import { dayOf, longDate, timeOf } from '@/lib/time'
import { ManageBooking } from '@/components/booking-form'
export const metadata = { title: 'Ma réservation', robots: { index: false }, referrer: 'no-referrer' as const }
export const dynamic = 'force-dynamic'
export default async function Page({ params }: { params: Promise<{ lang: string; token: string }> }) {
  const { lang, token } = await params, [r] = await sql`select * from reservations where token = ${token}`
  if (!r) notFound()
  return <RoomPage place="terrasse"><ManageBooking lang={lang as Lang} token={token} book={await bookProps(lang as Lang)} resa={{ date: dayOf(r.starts_at), time: timeOf(r.starts_at), party: r.party, area: r.area_pref, status: r.status, ref: r.ref, name: r.name, nice: longDate(r.starts_at, lang), past: +r.starts_at < Date.now() }} /></RoomPage>
}
