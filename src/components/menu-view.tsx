'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ALLERGENS, euro, type Category, type Lang, type Product } from '@/lib/types'
import { href, pick, tr } from '@/lib/i18n'
import { api } from '@/lib/client'

export type Live = { open: boolean; paused: boolean; soldOut: number[]; off: number[]; offOptions: number[]; prep: number; slots: { at: string; day: string; time: string; left: number }[] }
export function useLive(ms = 30000) {
  const [live, set] = useState<Live | null>(null)
  useEffect(() => { let on = true; const f = () => { if (!document.hidden) api<Live>('/api/live').then(d => on && set(d)).catch(() => {}) }; f(); const i = setInterval(f, ms); document.addEventListener('visibilitychange', f); return () => { on = false; clearInterval(i); document.removeEventListener('visibilitychange', f) } }, [ms])
  return live
}
export function Diet({ p, lang }: { p: Product; lang: Lang }) {
  const t = tr(lang), l = [p.vegan ? t('Vegan', 'Vegan') : p.vegetarian ? t('Végétarien', 'Vegetarian') : '', p.gluten_free ? t('Sans gluten', 'Gluten-free') : ''].filter(Boolean)
  return l.length ? <span className="text-[14px] font-medium text-ivy">{l.join(', ')}</span> : null
}
export const allergenText = (p: Product, lang: Lang) => p.allergens.map(a => ALLERGENS[a]?.[lang === 'en' ? 1 : 0]).filter(Boolean).join(', ')
type F = 'all' | 'vegetarian' | 'vegan' | 'gluten_free'
export function Filters({ lang, value, set }: { lang: Lang; value: F; set: (f: F) => void }) {
  const t = tr(lang), o: [F, string][] = [['all', t('Tout', 'All')], ['vegetarian', t('Végétarien', 'Vegetarian')], ['vegan', 'Vegan'], ['gluten_free', t('Sans gluten', 'Gluten-free')]]
  return <div role="group" aria-label={t('Filtrer', 'Filter')} className="flex flex-wrap gap-2">{o.map(([k, l]) => <button key={k} aria-pressed={value === k} onClick={() => set(k)} className="min-h-11 rounded-full border border-ink/30 px-4 text-[15px] font-medium transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{l}</button>)}</div>
}
export function CatNav({ cats, lang }: { cats: Category[]; lang: Lang }) {
  const [on, set] = useState(cats[0]?.id)
  useEffect(() => { const o = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && set(Number(e.target.id.slice(2)))), { rootMargin: '-25% 0px -65% 0px' }); cats.forEach(c => { const el = document.getElementById('c-' + c.id); if (el) o.observe(el) }); return () => o.disconnect() }, [cats])
  useEffect(() => { document.getElementById('n-' + on)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }) }, [on])
  return <nav aria-label={tr(lang)('Catégories', 'Categories')} className="rail sticky top-[72px] z-30 -mx-5 flex gap-7 overflow-x-auto border-b border-ink/20 bg-[#f5e9da]/75 px-5 backdrop-blur-xl md:mx-0 md:px-0">{cats.map(c => <a key={c.id} id={'n-' + c.id} href={'#c-' + c.id} aria-current={on === c.id || undefined} className="shrink-0 border-b-[3px] border-transparent py-3.5 font-medium text-ink-soft transition-colors aria-[current]:border-neon aria-[current]:text-ink">{pick(c, 'name', lang)}</a>)}</nav>
}
export function MenuView({ lang, categories, products }: { lang: Lang; categories: Category[]; products: Product[] }) {
  const t = tr(lang), live = useLive(), [f, set] = useState<F>('all')
  const list = products.filter(p => p.dine_in && (f === 'all' || p[f])), cats = categories.filter(c => list.some(p => p.category_id === c.id))
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><Filters lang={lang} value={f} set={set} /><Link href={href(lang, '/commander')} className="btn btn-ink">{t('Commander à emporter', 'Order takeaway')}</Link></div>
      <CatNav cats={cats} lang={lang} />
      {cats.map(c => (
        <section key={c.id} id={'c-' + c.id} className="scroll-mt-[130px] pt-14" aria-labelledby={'h-' + c.id}>
          <h2 id={'h-' + c.id} className="text-[clamp(32px,4.4vw,54px)]">{pick(c, 'name', lang)}</h2>
          <ul className="mt-6 grid grid-cols-1 gap-x-14 md:grid-cols-2">
            {list.filter(p => p.category_id === c.id).map(p => {
              const out = live ? live.soldOut.includes(p.id) : !p.available
              return (
                <li key={p.id} className="flex gap-3.5 border-b min-[380px]:gap-5 border-ink/15 py-6">
                  {p.image_url && <div className={`arch relative h-[100px] w-[78px] min-[380px]:h-[132px] min-[380px]:w-[104px] shrink-0 overflow-hidden bg-plaster-deep ${out ? 'grayscale' : ''}`}><Image src={p.image_url} alt="" fill sizes="110px" className="object-cover" /></div>}
                  <div className="min-w-0 grow">
                    <div className="flex items-baseline gap-3"><h3 className={`min-w-0 text-[20px] leading-tight break-words min-[380px]:text-[22px] ${out ? 'text-ink-soft' : ''}`}>{pick(p, 'name', lang)}</h3><span className="dots max-[379px]:hidden" /><span className="num ml-auto shrink-0 text-[18px] font-semibold">{out ? <span className="rounded-full bg-ink px-3 py-1 text-[14px] text-white">{t('Épuisé', 'Sold out')}</span> : euro(p.price_cents, lang)}</span></div>
                    <p className="mt-1.5 text-[16px] text-ink-soft">{pick(p, 'desc', lang)}</p>
                    <p className="mt-2 flex flex-wrap gap-x-4 text-[14px]">{p.daily && <span className="font-semibold text-neon">{t('Plat du jour', 'Dish of the day')}</span>}{p.suggestion && <span className="font-semibold text-neon">{t('Suggestion du chef', 'Chef’s suggestion')}</span>}<Diet p={p} lang={lang} /></p>
                    {p.groups.length > 0 && <details className="mt-2 text-[15px]"><summary className="link min-h-6 font-medium">{t('Choix et suppléments', 'Choices and extras')}</summary>{p.groups.map(g => <p key={g.id} className="mt-1.5 text-ink-soft"><span className="font-medium text-ink">{pick(g, 'name', lang)} : </span>{g.options.map(o => pick(o, 'name', lang) + (o.price_cents ? ` (+ ${euro(o.price_cents, lang)})` : '')).join(', ')}</p>)}</details>}
                    {p.origin && <p className="mt-1.5 text-[14px] text-ink-soft">{t('Origine : ', 'Origin: ')}{p.origin}</p>}
                    {p.allergens.length > 0 && <p className="mt-1.5 text-[14px] text-ink-soft">{t('Allergènes : ', 'Allergens: ')}{allergenText(p, lang)}</p>}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      {!cats.length && <p className="py-20 text-center text-[19px]">{t('Aucun plat ne correspond à ce filtre aujourd’hui.', 'No dish matches this filter today.')}</p>}
    </>
  )
}
