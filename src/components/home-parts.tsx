'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import type { Lang, Product } from '@/lib/types'
import { euro } from '@/lib/types'
import { href, pick, tr } from '@/lib/i18n'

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
        <h2 id="sig" className="max-w-[16ch] text-[clamp(34px,5vw,64px)]">{t('Les assiettes dont on parle', 'The plates people talk about')}</h2>
        <div className="mt-10 grid gap-10 md:mt-4 md:grid-cols-[1fr_minmax(300px,420px)] md:gap-16">
          <ul className="md:py-[22vh]">
            {items.map((p, i) => (
              <li key={p.id} data-i={i} ref={r => { refs.current[i] = r }} className={`py-6 transition-opacity duration-500 md:py-9 ${i === on ? '' : 'md:opacity-30'}`}>
                {p.image_url && <div className="arch relative mb-5 aspect-[4/5] w-[78%] overflow-hidden md:hidden"><Image src={p.image_url} alt="" fill sizes="80vw" className="object-cover" /></div>}
                <h3 className="text-[clamp(30px,5.2vw,72px)]">{pick(p, 'name', lang)}</h3>
                <p className="mt-3 max-w-[44ch] text-ink-soft md:text-[19px]">{pick(p, 'desc', lang)} <span className="num font-semibold text-ink">{euro(p.price_cents, lang)}</span></p>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <div className="halo arch sticky top-[16vh] h-[68vh] overflow-hidden bg-ivy">
              <AnimatePresence initial={false}>
                <motion.div key={cur?.id} initial={{ opacity: 0, scale: 1.14 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: .8, ease: [.22, .8, .24, 1] }} className="absolute inset-0">
                  {cur?.image_url ? <Image src={cur.image_url} alt={pick(cur, 'name', lang)} fill sizes="420px" className="object-cover" /> : <div className="grid h-full place-items-end p-9 pb-12 text-[clamp(34px,3.4vw,52px)] leading-[1.05] text-plaster" style={{ fontFamily: 'var(--font-display)' }}>{cur && pick(cur, 'name', lang)}</div>}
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
    <section className="bg-ink py-24 text-plaster md:py-32" aria-labelledby="ardoise">
      <div className="wrap grid gap-14 md:grid-cols-2 md:gap-20">
        {daily && <div>
          <h2 className="text-[clamp(34px,5vw,64px)]">{t('Le plat du jour', 'Dish of the day')}</h2>
          {daily.image_url && <div className="relative mt-8 aspect-[4/3] overflow-hidden rounded-[20px]"><Image src={daily.image_url} alt={pick(daily, 'name', lang)} fill sizes="(min-width:768px) 560px, 100vw" className="object-cover" /></div>}
          <p className="mt-6 flex items-baseline justify-between gap-6 text-[24px] leading-tight" style={{ fontFamily: 'var(--font-display)' }}><span>{pick(daily, 'name', lang)}</span><span className="num">{euro(daily.price_cents, lang)}</span></p>
          <p className="mt-2 text-plaster/75">{pick(daily, 'desc', lang)}</p>
        </div>}
        <div className="flex flex-col">
          <h2 id="ardoise" className="text-[clamp(34px,5vw,64px)]">{t('Sur l’ardoise du chef', 'On the chef’s slate')}</h2>
          <ul className="mt-6 grow">
            {items.map((p, i) => <motion.li key={p.id} initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: .7, delay: i * .08, ease: [.22, .8, .24, 1] }} className="border-b border-plaster/20 py-6">
              <p className="flex items-baseline justify-between gap-6 text-[22px] leading-tight md:text-[27px]" style={{ fontFamily: 'var(--font-display)' }}><span>{pick(p, 'name', lang)}</span><span className="num shrink-0">{euro(p.price_cents, lang)}</span></p>
              <p className="mt-1.5 text-plaster/75">{pick(p, 'desc', lang)}</p>
            </motion.li>)}
          </ul>
          <div className="mt-9 flex flex-wrap gap-3"><Link href={href(lang, '/carte')} className="btn bg-plaster text-ink hover:bg-white">{t('Toute la carte', 'Full menu')}</Link><Link href={href(lang, '/commander')} className="btn btn-line hover:!bg-plaster hover:!text-ink">{t('Commander à emporter', 'Order takeaway')}</Link></div>
        </div>
      </div>
    </section>
  )
}
export function Gallery({ lang, items, illustration }: { lang: Lang; items: { src: string; alt_fr: string; alt_en: string }[]; illustration: boolean }) {
  const t = tr(lang), ref = useRef<HTMLDivElement>(null), still = useReducedMotion()
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const a = useTransform(p, [0, 1], still ? [0, 0] : [70, -70]), b = useTransform(p, [0, 1], still ? [0, 0] : [-20, 40])
  return (
    <section ref={ref} className="overflow-hidden bg-ivy py-24 text-plaster md:py-32" aria-labelledby="galerie">
      <div className="wrap"><h2 id="galerie" className="text-[clamp(34px,5vw,64px)]">{t('En images', 'In pictures')}</h2>{illustration && <p className="mt-3 max-w-[60ch] text-plaster/80">{t('Photos d’illustration libres de droits, à remplacer par celles du restaurant.', 'Royalty-free illustration photos, to be replaced with the restaurant’s own.')}</p>}</div>
      <div className="rail mt-12 flex snap-x gap-4 overflow-x-auto px-5 pb-8 md:gap-6 md:px-10">
        {items.map((g, i) => <motion.figure key={g.src + i} style={{ y: i % 2 ? b : a }} className={`relative shrink-0 snap-center overflow-hidden ${i % 2 ? 'aspect-[4/5] w-[70vw] self-end rounded-[20px] md:w-[320px]' : 'arch aspect-[3/5] w-[62vw] md:w-[290px]'}`}><Image src={g.src} alt={pick(g, 'alt', lang)} fill sizes="(min-width:768px) 320px, 70vw" className="object-cover transition-transform duration-1000 hover:scale-105" /></motion.figure>)}
      </div>
    </section>
  )
}
export function Reviews({ lang, items }: { lang: Lang; items: { id: number; author: string; quote: string; source: string; url: string }[] }) {
  const t = tr(lang), [i, set] = useState(0)
  if (!items.length) return null
  const r = items[i]
  return (
    <section className="lime py-24 md:py-32" aria-labelledby="avis">
      <div className="wrap">
        <h2 id="avis" className="text-[clamp(26px,3vw,38px)]">{t('Ce qu’en disent les clients', 'What guests say')}</h2>
        <div className="mt-8 min-h-[330px] md:min-h-[300px]" aria-live="polite">
          <AnimatePresence mode="wait"><motion.blockquote key={r.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .4 }}>
            <p lang="fr" className="max-w-[24ch] text-[clamp(30px,4.6vw,62px)] leading-[1.08]" style={{ fontFamily: 'var(--font-display)' }}>« {r.quote} »</p>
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
      L.marker([lat, lng], { alt: label, icon: L.divIcon({ className: '', iconSize: [44, 56], iconAnchor: [22, 56], html: '<div style="width:44px;height:56px;border-radius:99px 99px 4px 4px;background:#d92c1f;box-shadow:0 0 0 3px #fff,0 8px 22px rgba(0,0,0,.35);display:grid;place-items:center;color:#fff;font:26px Sacramento,cursive">D</div>' }) }).addTo(map)
    }, { rootMargin: '300px' })
    if (ref.current) o.observe(ref.current)
    return () => { dead = true; o.disconnect(); map?.remove() }
  }, [lat, lng, label])
  return <div ref={ref} role="region" aria-label={tr(lang)('Carte : ', 'Map: ') + label} className="isolate h-[340px] w-full overflow-hidden rounded-[20px] bg-plaster-deep md:h-full md:min-h-[460px]" />
}
