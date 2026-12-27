import type { Metadata } from 'next'
import { tr } from '@/lib/i18n'
import type { Lang } from '@/lib/types'
import { getSettings } from '@/lib/settings'
import { bookProps } from '@/lib/book-props'
import { BookingForm } from '@/components/booking-form'
import { PageHead } from '@/components/page-head'
type P = { params: Promise<{ lang: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = (await params).lang as Lang, t = tr(l); return { title: t('Réserver une table', 'Book a table'), description: t('Réservez votre table chez Dam’Oui, en salle ou en terrasse, à Saint-Pierre-Quiberon. Confirmation immédiate.', 'Book your table at Dam’Oui, indoors or on the terrace, in Saint-Pierre-Quiberon. Instant confirmation.'), alternates: { canonical: l === 'en' ? '/en/reserver' : '/reserver', languages: { fr: '/reserver', en: '/en/reserver' } } } }
export default async function Page({ params }: P) {
  const lang = (await params).lang as Lang, t = tr(lang), [s, b] = await Promise.all([getSettings(), bookProps(lang)])
  return <div className="lime min-h-svh pt-[130px] pb-32"><div className="wrap"><PageHead title={t('Votre table vous attend', 'Your table is waiting')} />{s.reservations.enabled ? <BookingForm {...b} /> : <p className="mt-8 text-[20px]">{t('Les réservations en ligne sont fermées. Appelez-nous au ', 'Online booking is closed. Call us on ')}<a className="link" href={'tel:' + s.restaurant.phone.replace(/\s/g, '')}>{s.restaurant.phone}</a>.</p>}</div></div>
}
