'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import type { Lang, Product } from '@/lib/types'
import { euro } from '@/lib/types'
import { href, pick, tr } from '@/lib/i18n'
import { LampLight, Rise, Unveil, Words } from './motion'

/** Les noms des plats défilent ; la niche affiche le plat au centre de l'écran. */
export function Signatures({ lang, items }: { lang: Lang; items: Product[] }) {
  const t = tr(lang), [on, set] = useState(0), refs = useRef<(HTMLLIElement | null)[]>([])
  useEffect(() => {
    const o = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) set(Number((e.target as HTMLElement).dataset.i)) }, { rootMargin: '-46% 0px -46% 0px' })
    refs.current.forEach(r => r && o.observe(r)); return () => o.disconnect()
  }, [items.length])
  const cur = items[on]
  return (
    <section className="lime pt-24 pb-20 md:pt-32" aria-labelledby="sig">
      <div className="wrap">
        <h2 id="sig" className="max-w-[14ch] text-[clamp(40px,6.4vw,92px)]"><Words text={t('Les assiettes dont on parle', 'The plates people talk about')} /></h2>
        <div className="mt-10 grid gap-10 md:mt-4 md:grid-cols-[1fr_minmax(300px,420px)] md:gap-16">
          <ul className="md:py-[22vh]">
            {items.map((p, i) => (
              <li key={p.id} data-i={i} ref={r => { refs.current[i] = r }} className={`py-6 transition-[opacity,transform] duration-700 ease-soft md:py-9 ${i === on ? 'md:translate-x-4' : 'md:opacity-25'}`}>
                {p.image_url && <Unveil arch depth={14} className="mb-6 aspect-[4/5] w-[82%] md:hidden"><Image src={p.image_url} alt="" fill sizes="80vw" className="object-cover" /></Unveil>}
                <h3 className="text-[clamp(30px,5.2vw,72px)]">{pick(p, 'name', lang)}</h3>
                <p className="mt-3 max-w-[44ch] text-ink-soft md:text-[19px]">{pick(p, 'desc', lang)} <span className="num font-semibold text-ink">{euro(p.price_cents, lang)}</span></p>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <div className="halo arch sticky top-[16vh] h-[68vh] overflow-hidden bg-ivy">
              <AnimatePresence initial={false}>
                <motion.div key={cur?.id} initial={{ clipPath: 'inset(100% 0% 0% 0%)', scale: 1.22 }} animate={{ clipPath: 'inset(0% 0% 0% 0%)', scale: 1, zIndex: 1 }} exit={{ scale: 1.08, zIndex: 0, transition: { duration: 1 } }} transition={{ duration: 1.1, ease: [.22, .8, .24, 1] }} className="absolute inset-0">
                  {cur?.image_url ? <Image src={cur.image_url} alt={pick(cur, 'name', lang)} fill sizes="420px" className="object-cover" /> : <><Image src="/photos/deco-table.jpg" alt="" fill sizes="420px" className="object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-walnut via-walnut/40 to-transparent" /><div className="absolute inset-x-9 bottom-11 font-display text-[clamp(32px,3.1vw,46px)] leading-[1.1] text-linen">{cur && pick(cur, 'name', lang)}</div></>}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
/** L'ardoise : suggestions et plat du jour. */
export function Slate({ lang, daily, items }: { lang: Lang; daily?: Product; items: Product[] }) {
  const t = tr(lang)
  if (!daily && !items.length) return null
  return (
    <LampLight className="pt-[62vw] pb-24 md:pt-40 md:pb-36">
      <div className="wrap grid gap-14 md:grid-cols-[1fr_1.05fr] md:gap-24">
        {daily && <div>
          <h2 className="text-[clamp(38px,5vw,72px)]"><Words text={t('Le plat du jour', 'Dish of the day')} /></h2>
          {daily.image_url && <Unveil depth={24} className="mt-9 aspect-[4/3]"><Image src={daily.image_url} alt={pick(daily, 'name', lang)} fill sizes="(min-width:768px) 560px, 100vw" className="object-cover" /></Unveil>}
          <p className="mt-6 flex items-baseline justify-between gap-6 text-[24px] leading-tight" style={{ fontFamily: 'var(--font-display)' }}><span>{pick(daily, 'name', lang)}</span><span className="num">{euro(daily.price_cents, lang)}</span></p>
          <p className="mt-2 text-linen/80">{pick(daily, 'desc', lang)}</p>
        </div>}
        <div className="flex flex-col md:pt-[300px]">
          <h2 id="ardoise" className="text-[clamp(38px,5vw,72px)]"><Words text={t('Sur l’ardoise du chef', 'On the chef’s slate')} /></h2>
          <ul className="mt-6 grow">
            {items.map((p, i) => <motion.li key={p.id} initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: .7, delay: i * .08, ease: [.22, .8, .24, 1] }} className="border-b group border-linen/20 py-6">
              <p className="flex items-baseline justify-between gap-6 text-[22px] leading-tight md:text-[27px]" style={{ fontFamily: 'var(--font-display)' }}><span className="transition-transform duration-500 ease-soft group-hover:translate-x-2">{pick(p, 'name', lang)}</span><span className="num shrink-0 text-brass-lit">{euro(p.price_cents, lang)}</span></p>
              <p className="mt-1.5 text-linen/80">{pick(p, 'desc', lang)}</p>
            </motion.li>)}
          </ul>
          <div className="mt-9 flex flex-wrap gap-3"><Link href={href(lang, '/carte')} className="btn btn-red">{t('Toute la carte', 'Full menu')}</Link><Link href={href(lang, '/commander')} className="btn btn-ghost">{t('Commander à emporter', 'Order takeaway')}</Link></div>
        </div>
      </div>
    </LampLight>
  )
}
export function Gallery({ lang, items, illustration }: { lang: Lang; items: { src: string; alt_fr: string; alt_en: string }[]; illustration: boolean }) {
  const t = tr(lang), ref = useRef<HTMLElement>(null), row = useRef<HTMLDivElement>(null), still = useReducedMotion(), [span, setSpan] = useState(0)
  useEffect(() => { const f = () => setSpan(matchMedia('(min-width: 900px)').matches && !still && row.current ? Math.max(0, row.current.scrollWidth - innerWidth) : 0); f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [still, items.length])
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] }), p = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: .4 })
  const x = useTransform(p, v => -v * span)
  return (
    <section ref={ref} className="relative bg-walnut text-linen" style={span ? { height: `calc(100svh + ${span}px)` } : undefined} aria-labelledby="galerie">
      <div className={span ? 'sticky top-0 flex h-svh flex-col justify-center overflow-hidden pt-[72px]' : 'overflow-hidden py-24'}>
        <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-3"><h2 id="galerie" className="text-[clamp(38px,5vw,72px)]"><Words text={t('À table, on prend son temps', 'At the table, we take our time')} /></h2>{illustration && <p className="max-w-[44ch] text-[15px] text-linen/75">{t('Décor recréé en images de synthèse et photos d’illustration, à remplacer par celles du restaurant.', 'Computer-generated setting and stock photos, to be replaced with the restaurant’s own.')}</p>}</div>
        <motion.div ref={row} style={{ x }} className={`mt-10 flex w-max gap-4 px-5 md:gap-7 md:px-[max(40px,calc((100vw-1160px)/2))] ${span ? '' : 'rail !w-auto snap-x overflow-x-auto pb-6'}`}>
          {items.map((g, i) => <figure key={g.src + i} className={`group relative h-[min(56svh,520px)] shrink-0 snap-center overflow-hidden ${i % 3 === 0 ? 'arch aspect-[4/5]' : i % 3 === 1 ? 'aspect-[4/3] rounded-[18px] max-md:aspect-[4/5]' : 'aspect-[3/4] rounded-[18px]'}`}><Image src={g.src} alt={pick(g, 'alt', lang)} fill sizes="(min-width:768px) 700px, 90vw" className="object-cover transition-transform duration-[1600ms] ease-soft group-hover:scale-[1.06]" /></figure>)}
        </motion.div>
      </div>
    </section>
  )
}
export function Reviews({ lang, items }: { lang: Lang; items: { id: number; author: string; quote: string; source: string; url: string }[] }) {
  const t = tr(lang), [i, set] = useState(0)
  if (!items.length) return null
  const r = items[i]
  return (
    <section className="lime relative overflow-hidden py-28 md:pt-64 md:pb-32" aria-labelledby="avis">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/scene/lierre.webp" alt="" width={1200} height={420} loading="lazy" className="ivy-sway pointer-events-none absolute -top-2 right-[-3%] hidden w-[54%] max-w-[860px] md:block" />
      <div className="wrap relative">
        <h2 id="avis" className="text-[clamp(26px,3vw,38px)]">{t('Ce qu’en disent les clients', 'What guests say')}</h2>
        <div className="mt-8 min-h-[330px] md:min-h-[300px]" aria-live="polite">
          <AnimatePresence mode="wait"><motion.blockquote key={r.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .4 }}>
            <p lang="fr" className="max-w-[24ch] text-[clamp(32px,5vw,74px)] leading-[1.1]" style={{ fontFamily: 'var(--font-display)' }}>« {r.quote} »</p>
            <footer className="mt-6 text-ink-soft">{r.author}, {r.url ? <a className="link" href={r.url} target="_blank" rel="noopener noreferrer">{r.source}</a> : r.source}</footer>
          </motion.blockquote></AnimatePresence>
        </div>
        <div className="mt-8 flex gap-1">{items.map((x, n) => <button key={x.id} onClick={() => set(n)} aria-label={t('Avis de ', 'Review by ') + x.author} aria-pressed={n === i} className="group grid h-11 place-items-center px-1"><span className={`block h-2.5 rounded-full transition-all duration-300 ${n === i ? 'w-12 bg-ink' : 'w-2.5 bg-ink/30 group-hover:bg-ink/60'}`} /></button>)}</div>
      </div>
    </section>
  )
}
export function MapBox({ lat, lng, label, lang }: { lat: number; lng: number; label: string; lang: Lang }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let map: import('leaflet').Map | undefined, dead = false
    const o = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return; o.disconnect()
      const L = (await import('leaflet')).default; if (dead || !ref.current) return
      map = L.map(ref.current, { scrollWheelZoom: false }).setView([lat, lng], 15)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19 }).addTo(map)
      L.marker([lat, lng], { alt: label, icon: L.divIcon({ className: '', iconSize: [44, 56], iconAnchor: [22, 56], html: '<div style="width:44px;height:56px;border-radius:99px 99px 4px 4px;background:#2b1d14;box-shadow:0 0 0 3px #fff,0 8px 22px rgba(0,0,0,.35);display:grid;place-items:center;color:#fff;font:24px Marcellus,Georgia,serif">D</div>' }) }).addTo(map)
    }, { rootMargin: '300px' })
    if (ref.current) o.observe(ref.current)
    return () => { dead = true; o.disconnect(); map?.remove() }
  }, [lat, lng, label])
  return <div ref={ref} role="region" aria-label={tr(lang)('Carte : ', 'Map: ') + label} className="isolate h-[340px] w-full overflow-hidden rounded-[20px] bg-plaster-deep md:h-full md:min-h-[460px]" />
}
