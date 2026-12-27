import type { Metadata } from 'next'
import { getMenu } from '@/lib/menu'
import { getSettings } from '@/lib/settings'
import { onlineReady } from '@/lib/collect'
import { tr } from '@/lib/i18n'
import type { Lang } from '@/lib/types'
import { Shop } from '@/components/shop'
import { PageHead } from '@/components/page-head'
type P = { params: Promise<{ lang: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = (await params).lang as Lang, t = tr(l); return { title: t('Plats à emporter à Saint-Pierre-Quiberon', 'Takeaway in Saint-Pierre-Quiberon'), description: t('Commandez en ligne vos plats à emporter chez Dam’Oui et choisissez votre heure de retrait à Saint-Pierre-Quiberon.', 'Order takeaway online from Dam’Oui and choose your pick-up time in Saint-Pierre-Quiberon.'), alternates: { canonical: l === 'en' ? '/en/commander' : '/commander', languages: { fr: '/commander', en: '/en/commander' } } } }
export default async function Page({ params }: P) {
  const lang = (await params).lang as Lang, t = tr(lang), [{ categories, products }, s] = await Promise.all([getMenu(), getSettings()])
  return <div className="lime pt-[130px] pb-28"><div className="wrap"><PageHead title={t('À emporter', 'Takeaway')}>{t('Composez votre commande, choisissez votre heure, passez la chercher rue du Général de Gaulle.', 'Build your order, pick a time and collect it on rue du Général de Gaulle.')}</PageHead>
    <Shop lang={lang} categories={categories} products={products.filter(p => p.takeaway)} min={s.collect.minOrderCents} onsite={s.collect.onsitePayment} online={s.collect.onlinePayment && onlineReady()} upsell={s.features.upsell} phone={s.restaurant.phone} /></div></div>
}
