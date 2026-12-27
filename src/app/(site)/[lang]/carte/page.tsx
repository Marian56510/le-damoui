import type { Metadata } from 'next'
import { getMenu } from '@/lib/menu'
import { tr } from '@/lib/i18n'
import type { Lang } from '@/lib/types'
import { MenuView } from '@/components/menu-view'
import { PageHead } from '@/components/page-head'
type P = { params: Promise<{ lang: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = (await params).lang as Lang, t = tr(l); return { title: t('La carte', 'Menu'), description: t('La carte de Dam’Oui à Saint-Pierre-Quiberon : burgers, assiettes de saison, desserts maison, options végétariennes et sans gluten.', 'The Dam’Oui menu in Saint-Pierre-Quiberon: burgers, seasonal plates, home-made desserts, vegetarian and gluten-free options.'), alternates: { canonical: l === 'en' ? '/en/carte' : '/carte', languages: { fr: '/carte', en: '/en/carte' } } } }
export default async function Page({ params }: P) {
  const lang = (await params).lang as Lang, t = tr(lang), { categories, products } = await getMenu()
  return <div className="lime pt-[130px] pb-28"><div className="wrap"><PageHead title={t('La carte', 'The menu')}>{t('Elle change avec les saisons et l’humeur du chef. Une allergie ? Dites-le-nous avant de commander.', 'It changes with the seasons and the chef’s mood. Any allergy? Tell us before ordering.')}</PageHead><MenuView lang={lang} categories={categories} products={products} /></div></div>
}
