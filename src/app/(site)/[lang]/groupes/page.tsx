import type { Metadata } from 'next'
import { tr } from '@/lib/i18n'
import type { Lang } from '@/lib/types'
import { GroupForm } from '@/components/booking-form'
import { RoomPage } from '@/components/page-head'
type P = { params: Promise<{ lang: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = (await params).lang as Lang, t = tr(l); return { title: t('Groupes et privatisation', 'Groups and private hire'), description: t('Repas de groupe, fête de famille ou privatisation chez Dam’Oui, sur la presqu’île de Quiberon.', 'Group meals, family parties or private hire at Dam’Oui on the Quiberon peninsula.'), alternates: { canonical: l === 'en' ? '/en/groupes' : '/groupes', languages: { fr: '/groupes', en: '/en/groupes' } } } }
export default async function Page({ params }: P) {
  const lang = (await params).lang as Lang, t = tr(lang)
  return <RoomPage bare place="banquette" title={t('À plusieurs, c’est meilleur', 'Better together')} intro={t('Repas de groupe, anniversaire, séminaire ou privatisation : racontez-nous votre projet et nous préparons une proposition.', 'Group meal, birthday, seminar or private hire: tell us about it and we’ll prepare an offer.')}><div className="mx-auto max-w-[760px]"><GroupForm lang={lang} /></div></RoomPage>
}
