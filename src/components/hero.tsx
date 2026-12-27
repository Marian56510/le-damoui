'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { useStill } from './use-still'
import type { Lang } from '@/lib/types'
import { href, tr } from '@/lib/i18n'
import { Sign } from './sign'

export const SCENE = '/photos/salle.jpg'
const useShift = (v: MotionValue<number>, k: number) => useTransform(v, n => n * -k)
const soft = { stiffness: 90, damping: 26, mass: .5 }
function Layer({ name, className = '', eager = false }: { name: string; className?: string; eager?: boolean }) {
  return (
    <picture>
      <source media="(min-aspect-ratio: 1/1)" srcSet={`/scene/large-${name}.webp`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/scene/haut-${name}.webp`} alt="" draggable={false} fetchPriority={eager ? 'high' : 'auto'} className={`absolute inset-0 h-full w-full ${className}`} />
    </picture>
  )
}
/** La salle au crépuscule : l'enseigne se trace, les lampes s'allument, puis le défilement avance vers la niche de pierre. */
export function Hero({ lang, image, tagline, story }: { lang: Lang; image: string; tagline: string; story: string }) {
  const t = tr(lang), ref = useRef<HTMLElement>(null), still = useStill(), scene = image === SCENE
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] }), p = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: .4 })
  const mx = useMotionValue(0), my = useMotionValue(0), x = useSpring(mx, soft), y = useSpring(my, soft)
  useEffect(() => {
    if (still || !matchMedia('(pointer: fine)').matches) return
    const f = (e: PointerEvent) => { mx.set(e.clientX / innerWidth - .5); my.set(e.clientY / innerHeight - .5) }
    addEventListener('pointermove', f, { passive: true }); return () => removeEventListener('pointermove', f)
  }, [still, mx, my])
  const bx = useShift(x, 10), by = useShift(y, 6), ix = useShift(x, 22), lx = useShift(x, 34), ly = useShift(y, 14), tx = useShift(x, 56), ty = useShift(y, 20)
  const bg = useTransform(p, [0, 1], [1.02, 1.62]), ivy = useTransform(p, [0, 1], [1.03, 1.9]), ivyY = useTransform(p, [0, .8], ['0%', '-34%'])
  const lamp = useTransform(p, [0, .8], [1.02, 2.3]), lampY = useTransform(p, [0, .8], ['0%', '-95%']), table = useTransform(p, [0, .8], [1.04, 1.7]), tableY = useTransform(p, [0, .7], ['0%', '55%'])
  const out = useTransform(p, [0, .3], [1, 0]), lift = useTransform(p, [0, .34], [0, -80]), into = useTransform(p, [.5, .76], [0, 1]), rise = useTransform(p, [.5, .8], [60, 0])
  const click = useTransform(p, v => (v > .22 ? 'none' : 'auto')), click2 = useTransform(p, v => (v > .6 ? 'auto' : 'none'))
  const night = useTransform(p, [.6, 1], [0, 1])
  const o = 'origin-[70%_56%] portrait:origin-[69%_56%]'
  return (
    <section ref={ref} className={`relative bg-walnut text-linen ${still ? '' : 'h-[260svh]'}`}>
      <div className={still ? 'relative h-svh overflow-hidden' : 'sticky top-0 h-svh overflow-hidden'}>
        {scene ? (
          <div role="img" aria-label={t('Illustration inspirée de la salle : suspension tressée, lierre, niche de pierre éclairée et table dressée', 'Illustration inspired by the room: woven pendant, ivy, lit stone niche and laid table')} className="stage absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 portrait:-translate-y-[60%]">
            <motion.div style={{ scale: bg, x: bx, y: by }} className={`absolute inset-0 ${o}`}><Layer name="fond" eager /></motion.div>
            <motion.div style={{ scale: ivy, x: ix, y: ivyY }} className="absolute inset-0 origin-[60%_0%]"><Layer name="lierre" className="ivy-sway" /></motion.div>
            <motion.div style={{ x: lx, y: ly }} className="absolute inset-0"><motion.div style={{ scale: lamp, y: lampY }} className="absolute inset-0 origin-[64%_30%] portrait:origin-[40%_30%]"><Layer name="lampe" className="lamp-hang" /></motion.div></motion.div>
            <motion.div style={{ x: tx, y: ty }} className="absolute inset-0"><motion.div style={{ scale: table, y: tableY }} className="absolute inset-0 origin-[50%_100%]"><Layer name="table" /></motion.div></motion.div>
            <Layer name="soir" className="lights-up scale-[1.03]" />
          </div>
        ) : <motion.div style={{ scale: bg }} className="absolute inset-0"><Image src={image} alt="" fill priority sizes="100vw" quality={80} className="object-cover" /></motion.div>}
        <div aria-hidden className="absolute inset-0 landscape:bg-[linear-gradient(90deg,rgb(32_18_9/.80)_0%,rgb(32_18_9/.58)_30%,rgb(32_18_9/.10)_60%,transparent_75%)] portrait:bg-[linear-gradient(0deg,rgb(32_18_9/.94)_0%,rgb(32_18_9/.84)_42%,rgb(32_18_9/.42)_62%,transparent_80%)]" />
        {!still && <motion.div aria-hidden style={{ opacity: night }} className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-walnut to-transparent" />}
        <div aria-hidden className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-walnut/75 to-transparent" />
        <motion.div style={{ opacity: out, y: lift, pointerEvents: click }} className="absolute inset-0 flex items-end pb-[calc(160px+env(safe-area-inset-bottom))] md:items-center md:pt-10 md:pb-0">
          <div className="wrap">
            <h1><span className="sr-only">Dam’Oui, restaurant à Saint-Pierre-Quiberon</span><Sign lit draw delay={.5} className="w-[min(58vw,34svh)] md:w-[min(40vw,70svh,600px)]" /></h1>
            <p className="hero-in mt-4 max-w-[26ch] font-display text-[clamp(21px,2.3vw,34px)] leading-[1.22] md:mt-7" style={{ animationDelay: '2.1s' }}>{tagline}</p>
            <div className="hero-in mt-5 flex flex-wrap gap-2 max-md:[&_.btn]:px-3.5 max-md:[&_.btn]:text-[14px] md:mt-9 md:gap-3" style={{ animationDelay: '2.4s' }}>
              <Link href={href(lang, '/reserver')} className="btn btn-red">{t('Réserver une table', 'Book a table')}</Link>
              <Link href={href(lang, '/commander')} className="btn btn-ghost">{t('Commander à emporter', 'Order takeaway')}</Link>
            </div>
          </div>
        </motion.div>
        {!still && <motion.div style={{ opacity: into, y: rise, pointerEvents: click2 }} className="absolute inset-0 flex items-end pb-[calc(104px+env(safe-area-inset-bottom))] md:items-center md:pb-0">
          <div className="wrap"><Story lang={lang} story={story} /></div>
        </motion.div>}
      </div>
      {still && <div className="wrap py-20"><Story lang={lang} story={story} /></div>}
    </section>
  )
}
function Story({ lang, story }: { lang: Lang; story: string }) {
  const t = tr(lang)
  return <div className="max-w-[600px]"><h2 className="text-[clamp(36px,5vw,76px)]">{t('Un chef d’ici, des saveurs d’ailleurs.', 'A local chef, flavours from elsewhere.')}</h2><p className="mt-4 max-w-[50ch] text-[16px] text-linen/90 md:mt-7 md:text-[19px]">{story}</p><Link href={href(lang, '/carte')} className="btn btn-ghost mt-6 md:mt-9">{t('Voir la carte', 'See the menu')}</Link></div>
}
