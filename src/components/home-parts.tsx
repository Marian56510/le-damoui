'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from 'motion/react'
import { useStill } from './use-still'
import type { Lang, Product } from '@/lib/types'
import { euro } from '@/lib/types'
import { href, pick, tr } from '@/lib/i18n'
import { Rise, Unveil, Words } from './motion'
import { Ivy, Pendant, Room } from './room'
import { Sign } from './sign'

/** Les noms des plats défilent ; la niche affiche le plat au centre de l'écran. */
export function Signatures({ lang, items }: { lang: Lang; items: Product[] }) {
  const t = tr(lang), [on, set] = useState(0), refs = useRef<(HTMLLIElement | null)[]>([])
  useEffect(() => {
    const o = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) set(Number((e.target as HTMLElement).dataset.i)) }, { rootMargin: '-46% 0px -46% 0px' })
    refs.current.forEach(r => r && o.observe(r)); return () => o.disconnect()
  }, [items.length])
  const cur = items[on]
  return (
    <Room place="mur" label="sig" shade="bg-gradient-to-r from-walnut/78 via-walnut/42 to-transparent max-md:bg-walnut/40" className="pt-28 pb-24 md:pt-44">
      <Ivy className="-top-8 left-[-6%] w-[150%] md:w-[70%]" />
      <div className="wrap relative">
        <h2 id="sig" className="max-w-[14ch] text-[clamp(40px,6.4vw,92px)]"><Words text={t('Les assiettes dont on parle', 'The plates people talk about')} /></h2>
        <div className="mt-10 grid gap-10 md:mt-4 md:grid-cols-[1fr_minmax(300px,430px)] md:gap-16">
          <ul className="md:py-[22vh]">
            {items.map((p, i) => (
              <li key={p.id} data-i={i} ref={r => { refs.current[i] = r }} className={`py-8 transition-[opacity,transform] duration-700 ease-soft md:py-9 ${i === on ? 'md:translate-x-4' : 'md:opacity-30'}`}>
                {p.image_url && <div className="niche arch relative mx-auto mb-8 aspect-[4/5] w-[84%] overflow-hidden md:hidden"><Unveil arch depth={0} className="absolute inset-0"><Image src={p.image_url} alt="" fill sizes="80vw" className="object-cover" /></Unveil></div>}
                <h3 className="text-[clamp(32px,5.2vw,72px)]">{pick(p, 'name', lang)}</h3>
                <p className="mt-3 max-w-[44ch] text-linen/85 md:text-[19px]">{pick(p, 'desc', lang)} <span className="num font-semibold text-brass-lit">{euro(p.price_cents, lang)}</span></p>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <div className="niche arch sticky top-[16vh] h-[70vh] overflow-hidden">
              <AnimatePresence initial={false}>
                <motion.div key={cur?.id} initial={{ clipPath: 'inset(100% 0% 0% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)', transition: { duration: 1.1, delay: .2, ease: [.22, .8, .24, 1] } }} exit={{ clipPath: 'inset(0% 0% 100% 0%)', transition: { duration: .6, ease: [.6, 0, .8, .3] } }} className="absolute inset-0">
                  {cur?.image_url ? <motion.div initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ duration: 1.8, delay: .3, ease: [.22, .8, .24, 1] }} className="absolute inset-0"><Image src={cur.image_url} alt={pick(cur, 'name', lang)} fill sizes="430px" className="object-cover" /></motion.div> : <div className="absolute inset-0 flex items-end bg-gradient-to-t from-walnut/90 via-walnut/35 to-transparent p-9 pb-12 font-display text-[clamp(32px,3.1vw,46px)] leading-[1.1]">{cur && pick(cur, 'name', lang)}</div>}
                </motion.div>
              </AnimatePresence>
              <div aria-hidden className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0_60px_10px_rgb(60_28_8/.55)]" />
            </div>
          </div>
        </div>
      </div>
    </Room>
  )
}
/** L'ardoise : la carte s'ouvre sur la table, plat du jour à gauche, suggestions à droite. */
export function Slate({ lang, daily, items }: { lang: Lang; daily?: Product; items: Product[] }) {
  const t = tr(lang), ref = useRef<HTMLDivElement>(null), still = useStill(), { scrollYProgress } = useScroll({ target: ref, offset: ['start 78%', 'start 14%'] }), p = useSpring(scrollYProgress, { stiffness: 90, damping: 24 })
  const turn = useTransform(p, [.1, 1], still ? [0, 0] : [180, 0]), slide = useTransform(p, [.1, 1], still ? ['0%', '0%'] : ['-25%', '0%']), tilt = useTransform(p, [0, 1], still ? [0, 0] : [14, 0]), deg = useTransform(turn, n => n + 'deg')
  if (!daily && !items.length) return null
  const both = !!daily && items.length > 0
  const left = daily && <div className="page relative h-full rounded-[10px] p-6 md:rounded-r-none md:p-11">
    <h2 className="text-[clamp(34px,3.9vw,58px)]">{t('Le plat du jour', 'Dish of the day')}</h2>
    {daily.image_url && <div className="relative mt-7 aspect-[4/3] overflow-hidden rounded-[6px]"><Image src={daily.image_url} alt={pick(daily, 'name', lang)} fill sizes="(min-width:768px) 520px, 90vw" className="object-cover" /></div>}
    <p className="mt-7 flex items-baseline gap-3 font-display text-[24px] leading-tight md:text-[28px]"><span>{pick(daily, 'name', lang)}</span><span className="dots" /><span className="num text-neon">{euro(daily.price_cents, lang)}</span></p>
    <p className="mt-2 text-ink-soft">{pick(daily, 'desc', lang)}</p>
    <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-24 bg-gradient-to-l from-[#7a5636]/35 to-transparent md:block" />
  </div>
  return (
    <Room place="table" label={items.length ? 'ardoise' : undefined} shade="" className="py-32 md:py-52">
      <div ref={ref} className="wrap [perspective:2400px]">
        <motion.div style={both ? { rotateX: tilt } : undefined} className="[transform-style:preserve-3d]">
          <motion.div style={{ '--slide': both ? slide : '0%' } as never} className={`grid gap-5 [transform-style:preserve-3d] md:translate-x-[var(--slide)] md:gap-0 ${both ? 'md:grid-cols-2' : 'mx-auto max-w-[640px]'}`}>
            {left && (both ? <motion.div style={{ '--turn': deg } as never} className="relative origin-right [transform-style:preserve-3d] md:z-10 md:[transform:rotateY(var(--turn))]">
              <div className="h-full rounded-[10px] shadow-[0_30px_60px_-18px_rgb(20_8_2/.7)] [backface-visibility:hidden]">{left}</div>
              <div aria-hidden className="cover absolute inset-0 hidden place-items-center rounded-[10px] text-brass-lit [backface-visibility:hidden] [transform:rotateY(180deg)] md:grid"><div className="absolute inset-5 rounded-[4px] border border-brass/45" /><Sign className="w-[52%]" width={16} /></div>
            </motion.div> : left)}
            {items.length > 0 && <div className="page relative flex flex-col rounded-[10px] p-6 shadow-[0_30px_60px_-18px_rgb(20_8_2/.7)] md:rounded-l-none md:p-11">
              <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-20 bg-gradient-to-r from-[#7a5636]/30 to-transparent md:block" />
              <h2 id="ardoise" className="relative text-[clamp(34px,3.9vw,58px)]">{t('Sur l’ardoise du chef', 'On the chef’s slate')}</h2>
              <ul className="relative mt-4 grow">{items.map(p => <li key={p.id} className="py-4"><p className="flex items-baseline gap-3 font-display text-[22px] leading-tight md:text-[25px]"><span>{pick(p, 'name', lang)}</span><span className="dots" /><span className="num shrink-0 text-neon">{euro(p.price_cents, lang)}</span></p><p className="mt-1 text-[16px] text-ink-soft">{pick(p, 'desc', lang)}</p></li>)}</ul>
              <div className="relative mt-6 flex flex-wrap gap-3"><Link href={href(lang, '/carte')} className="btn btn-red">{t('Toute la carte', 'Full menu')}</Link><Link href={href(lang, '/commander')} className="btn btn-line">{t('Commander à emporter', 'Order takeaway')}</Link></div>
            </div>}
          </motion.div>
        </motion.div>
      </div>
    </Room>
  )
}
/** Le lieu : on lève les yeux vers la suspension. */
export function Lieu({ lang, text, facts }: { lang: Lang; text: string; facts: string[] }) {
  const t = tr(lang)
  return (
    <Room place="mur" label="lieu" shade="bg-gradient-to-r from-walnut/75 via-walnut/35 to-walnut/10" className="overflow-x-clip pt-[88vw] pb-28 md:pt-64 md:pb-48">
      <Ivy className="-top-6 right-[-20%] w-[150%] md:right-[-4%] md:w-[72%]" />
      <Pendant className="absolute -top-6 left-[2%] w-[96%] md:top-0 md:right-[2%] md:left-auto md:w-[min(54vw,820px)]" />
      <div className="wrap relative grid gap-14 md:grid-cols-[1.15fr_1fr] md:gap-24">
        <div className="md:pt-10"><h2 id="lieu" className="text-[clamp(42px,6.4vw,96px)]"><Words text={t('Du bois, du lierre, une lumière dorée', 'Wood, ivy and golden light')} /></h2>
          <Rise delay={.15}><p className="mt-7 max-w-[46ch] text-[19px] text-linen/90">{text}</p><p className="mt-7 text-[19px]"><strong className="font-semibold">Ferdinand Bakha</strong><span className="text-linen/80">, {t('chef et fondateur', 'chef and founder')}</span></p></Rise></div>
        <ul className="self-end border-t border-linen/25 md:mt-[min(34vw,480px)]">{facts.map((f, i) => <li key={f} className="border-b border-linen/25 py-3.5 text-[18px]"><Rise delay={i * .05}>{f}</Rise></li>)}</ul>
      </div>
    </Room>
  )
}
/** La galerie : des cadres le long de la banquette. Le mur, les cadres et le lierre glissent à des vitesses différentes. */
export function Gallery({ lang, items, illustration }: { lang: Lang; items: { src: string; alt_fr: string; alt_en: string }[]; illustration: boolean }) {
  const t = tr(lang), ref = useRef<HTMLElement>(null), row = useRef<HTMLDivElement>(null), wall = useRef<HTMLImageElement>(null), still = useStill(), [[span, back], setSpan] = useState([0, 0])
  useEffect(() => { const f = () => setSpan(matchMedia('(min-width: 900px)').matches && !still && row.current ? [Math.max(0, row.current.scrollWidth - innerWidth), Math.max(0, (wall.current?.offsetWidth ?? 0) - innerWidth)] : [0, 0]); f(); const w = wall.current; w?.addEventListener('load', f); addEventListener('resize', f); return () => { removeEventListener('resize', f); w?.removeEventListener('load', f) } }, [still, items.length])
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] }), p = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: .4 })
  const x = useTransform(p, v => -v * span), bx = useTransform(p, v => -v * Math.min(back, span * .6)), fx = useTransform(p, v => -v * span * 1.35)
  return (
    <section ref={ref} className="relative isolate bg-walnut text-linen" style={span ? { height: `calc(100svh + ${span}px)` } : undefined} aria-labelledby="galerie">
      <div className={span ? 'sticky top-0 flex h-svh flex-col overflow-hidden pt-[104px]' : 'relative overflow-hidden pt-28 pb-[230px]'}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <motion.img ref={wall} style={{ x: bx }} src="/scene/banquette.webp" alt="" aria-hidden width={2560} height={960} loading="lazy" className="absolute top-0 left-0 -z-10 h-full w-auto min-w-full max-w-none object-cover object-bottom" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-walnut/90 via-walnut/30 to-transparent to-60%" /><div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[9%] bg-gradient-to-t from-walnut to-transparent" />
        <div className="wrap relative z-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-3"><h2 id="galerie" className="text-[clamp(38px,5vw,72px)]"><Words text={t('À table, on prend son temps', 'At the table, we take our time')} /></h2>{illustration && <p className="max-w-[44ch] text-[15px] text-linen/85">{t('Décor recréé en images de synthèse et photos d’illustration, à remplacer par celles du restaurant.', 'Computer-generated setting and stock photos, to be replaced with the restaurant’s own.')}</p>}</div>
        <motion.div ref={row} style={{ x }} className={`flex w-max items-center gap-6 px-5 md:gap-16 md:px-[max(40px,calc((100vw-1160px)/2))] ${span ? 'mt-[4svh]' : 'rail mt-10 !w-auto snap-x overflow-x-auto pb-12'}`}>
          {items.map((g, i) => <figure key={g.src + i} className={`frame group shrink-0 snap-center ${i % 3 === 0 ? 'arch h-[min(52svh,500px)] aspect-[4/5]' : i % 3 === 1 ? 'h-[min(40svh,380px)] aspect-[4/3] rounded-[4px] max-md:aspect-[4/5]' : 'h-[min(47svh,450px)] aspect-[3/4] rounded-[4px]'}`}><div className="relative h-full w-full overflow-hidden rounded-[inherit]"><Image src={g.src} alt={pick(g, 'alt', lang)} fill sizes="(min-width:768px) 640px, 90vw" className="object-cover transition-transform duration-[1600ms] ease-soft group-hover:scale-[1.07]" /></div></figure>)}
        </motion.div>
        {span > 0 && <motion.div aria-hidden style={{ x: fx }} className="pointer-events-none absolute top-0 left-0 h-0 w-full">{[62, 175, 290].map(l => <div key={l} className="absolute -top-10 w-[62vw]" style={{ left: l + 'vw' }}><Ivy className="top-0 left-0 w-full opacity-60 blur-[1.5px] brightness-75" /></div>)}</motion.div>}
      </div>
    </section>
  )
}
/** Les avis se lisent dans le miroir en laiton. */
export function Reviews({ lang, items }: { lang: Lang; items: { id: number; author: string; quote: string; source: string; url: string }[] }) {
  const t = tr(lang), [i, set] = useState(0)
  if (!items.length) return null
  const r = items[i], n = r.quote.length
  return (
    <Room place="mur" label="avis" shade="bg-walnut/28" className="overflow-x-clip py-32 md:py-36">
      <div className="wrap relative flex flex-col items-center text-center">
        <h2 id="avis" className="text-[clamp(34px,5vw,72px)]"><Words text={t('Ce qu’en disent les clients', 'What guests say')} /></h2>
        <Unveil depth={24} round className="mt-10 aspect-square w-[min(94vw,68svh,720px)] shrink-0 max-md:w-[94vw] md:mt-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/scene/miroir.webp" alt="" width={1000} height={1000} loading="lazy" className="absolute inset-0 h-full w-full" />
          <div aria-hidden className="absolute inset-[6%] rounded-full bg-[radial-gradient(closest-side,rgb(36_22_13/.78),rgb(36_22_13/.5)_70%,transparent)]" />
          <div className="absolute inset-0 grid place-items-center px-[14%]" aria-live="polite">
            <AnimatePresence mode="wait"><motion.blockquote key={r.id} initial={{ opacity: 0, filter: 'blur(10px)', scale: .96 }} animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }} exit={{ opacity: 0, filter: 'blur(8px)', scale: 1.03 }} transition={{ duration: .55 }}>
              <p lang="fr" className={`font-display leading-[1.18] ${n > 260 ? 'text-[clamp(14px,2vw,19px)]' : n > 130 ? 'text-[clamp(17px,2.4vw,26px)]' : 'text-[clamp(21px,3.4vw,40px)]'}`}>« {r.quote} »</p>
              <footer className="mt-4 text-[15px] text-linen/90 md:mt-6 md:text-[17px]">{r.author}, {r.url ? <a className="link" href={r.url} target="_blank" rel="noopener noreferrer">{r.source}</a> : r.source}</footer>
            </motion.blockquote></AnimatePresence>
          </div>
        </Unveil>
        <div className="mt-8 flex gap-1">{items.map((x, k) => <button key={x.id} onClick={() => set(k)} aria-label={t('Avis de ', 'Review by ') + x.author} aria-pressed={k === i} className="group grid h-11 min-w-6 place-items-center px-1"><span className={`block h-2.5 rounded-full transition-all duration-300 ${k === i ? 'w-12 bg-brass-lit' : 'w-2.5 bg-linen/45 group-hover:bg-linen/80'}`} /></button>)}</div>
      </div>
    </Room>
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
  return <div ref={ref} role="region" aria-label={tr(lang)('Carte : ', 'Map: ') + label} className="isolate h-[340px] w-full overflow-hidden rounded-[14px] bg-plaster-deep md:rounded-l-none shadow-[0_30px_60px_-18px_rgb(20_8_2/.7)] md:h-full md:min-h-[460px]" />
}
