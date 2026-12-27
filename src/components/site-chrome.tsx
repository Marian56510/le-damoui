'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { Lang } from '@/lib/types'
import { href, tr } from '@/lib/i18n'
import { Sign } from './sign'

export const Icon = ({ d, size = 22 }: { d: string; size?: number }) => <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
export const I = {
  menu: 'M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3V3Zm4 5h6M9 12h6', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', bag: 'M5 8h14l-1 13H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2', phone: 'M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z',
  x: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M5 13l4 4L19 7', arrow: 'M5 12h14M13 6l6 6-6 6', back: 'M19 12H5M11 6l-6 6 6 6', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2', alert: 'M12 4 2.5 20h19L12 4Zm0 6v4m0 3v.01', chair: 'M7 3v9h9M7 12v9m9-9v9M7 16h9', trash: 'M5 7h14M9 7V4h6v3m-8 0 1 14h8l1-14', print: 'M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z', undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', move: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
}

export function DemoBar({ lang }: { lang: Lang }) {
  return <p className="no-print bg-walnut px-4 py-2 text-center text-[13px] leading-snug text-linen">{tr(lang)('Maquette non officielle : carte, prix et horaires à confirmer. Aucune commande n’est préparée.', 'Unofficial demo: menu, prices and hours to be confirmed. No order is actually prepared.')}</p>
}
export function Header({ lang, over = false }: { lang: Lang; over?: boolean }) {
  const t = tr(lang), path = usePathname(), [scrolled, set] = useState(false)
  const bare = path.replace(/^\/(en|fr)(?=\/|$)/, '') || '/', home = bare === '/'
  useEffect(() => { const f = () => set(scrollY > (home ? innerHeight * 2.4 : 90)); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [home])
  const light = !scrolled, hide = home && light
  const nav = [['/carte', t('La carte', 'Menu')], ['/commander', t('À emporter', 'Takeaway')], ['/groupes', t('Groupes', 'Groups')], [home ? '#infos' : '/#infos', t('Infos', 'Visit')]]
  return (
    <header className={`no-print sticky top-0 z-40 -mb-[72px] text-linen h-[72px] transition-colors duration-500 ${light ? '' : 'bg-walnut/82 backdrop-blur-md'}`}>
      <div className="wrap flex h-full items-center justify-between gap-6">
        <Link href={href(lang, '/')} aria-label="Dam’Oui, accueil" className={`transition-opacity duration-700 ${hide ? 'pointer-events-none opacity-0' : 'text-[#ff6a4a]'}`} tabIndex={hide ? -1 : 0}><Sign className="h-[52px]" width={26} /></Link>
        <nav className="flex items-center gap-7 text-[16px] font-medium" aria-label={t('Navigation principale', 'Main navigation')}>
          {nav.map(([h, l]) => <Link key={h} href={h.startsWith('#') ? h : href(lang, h)} className="hidden underline-offset-8 hover:underline md:block">{l}</Link>)}
          <Link href={lang === 'fr' ? '/en' + (home ? '' : bare) : bare} hrefLang={lang === 'fr' ? 'en' : 'fr'} className="grid min-h-11 place-items-center px-1 underline-offset-8 hover:underline"><span className="sr-only">{lang === 'fr' ? 'English version' : 'Version française'}</span><span aria-hidden>{lang === 'fr' ? 'EN' : 'FR'}</span></Link>
          <Link href={href(lang, '/reserver')} className="btn btn-red !hidden md:!inline-flex">{t('Réserver une table', 'Book a table')}</Link>
        </nav>
      </div>
    </header>
  )
}
export function MobileBar({ lang, phone }: { lang: Lang; phone: string }) {
  const t = tr(lang), path = usePathname()
  const items = [[href(lang, '/carte'), t('Carte', 'Menu'), I.menu], [href(lang, '/reserver'), t('Réserver', 'Book'), I.cal], [href(lang, '/commander'), t('Commander', 'Order'), I.bag], ['tel:' + phone.replace(/\s/g, ''), t('Appeler', 'Call'), I.phone]]
  if (/\/(commander|commande|reservation)/.test(path)) return null
  return (
    <nav aria-label={t('Accès rapides', 'Quick access')} className="no-print fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 grid grid-cols-4 rounded-[22px] bg-walnut/92 text-linen shadow-2xl shadow-walnut/50 backdrop-blur-lg md:hidden">
      {items.map(([h, l, d]) => <a key={l} href={h} aria-current={path.endsWith(h) ? 'page' : undefined} className="flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[13px] font-medium aria-[current=page]:text-brass-lit"><Icon d={d} />{l}</a>)}
    </nav>
  )
}
