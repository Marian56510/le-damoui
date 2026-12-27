'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useSyncExternalStore } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import type { Lang } from '@/lib/types'
import { href, tr } from '@/lib/i18n'
import { Ivy } from './ivy'

const useWide = () => useSyncExternalStore(c => { const m = matchMedia('(min-width: 900px)'); m.addEventListener('change', c); return () => m.removeEventListener('change', c) }, () => matchMedia('(min-width: 900px)').matches, () => true)

/** La photo plein écran se resserre au défilement jusqu'à devenir la niche de pierre rétroéclairée de la salle. */
export function Hero({ lang, image, tagline, story }: { lang: Lang; image: string; tagline: string; story: string }) {
  const t = tr(lang), ref = useRef<HTMLElement>(null), still = useReducedMotion(), wide = useWide()
  const { scrollYProgress: raw } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const p = useTransform(raw, [0, .72], [0, 1], { clamp: true })
  const T = wide ? { top: '15%', left: '9%', right: '57%', bottom: '9%' } : { top: '13%', left: '20%', right: '20%', bottom: '50%' }
  const top = useTransform(p, [0, 1], ['0%', T.top]), left = useTransform(p, [0, 1], ['0%', T.left]), right = useTransform(p, [0, 1], ['0%', T.right]), bottom = useTransform(p, [0, 1], ['0%', T.bottom])
  const radius = useTransform(p, [0, .25, 1], ['0px 0px 0px 0px', '300px 300px 0px 0px', '900px 900px 0px 0px'])
  const glow = useTransform(p, [.45, 1], [0, 1]), dark = useTransform(p, [0, .8], [1, 0]), intro = useTransform(p, [0, .3], [1, 0]), lift = useTransform(p, [0, .4], [0, -90])
  const text = useTransform(p, [.84, 1], [0, 1]), rise = useTransform(p, [.82, 1], [40, 0]), vine = useTransform(p, [.4, 1], [-260, 0])
  const pe = useTransform(p, v => (v > .3 ? 'none' : 'auto'))
  return (
    <section ref={ref} className={`lime relative -mt-0 ${still ? '' : 'h-[230svh]'}`}>
      <div className={still ? 'relative min-h-svh' : 'sticky top-0 h-svh overflow-hidden'}>
        <motion.div aria-hidden style={{ top, left, right, bottom, borderRadius: radius, opacity: glow }} className="halo absolute" />
        <motion.div style={{ top, left, right, bottom, borderRadius: radius }} className="absolute overflow-hidden bg-ink">
          <Image src={image} alt={t('Burger smashé au cheddar fondu, dans un pain brioché', 'Smashed burger with melted cheddar in a brioche bun')} fill priority sizes="100vw" quality={80} className="object-cover object-[50%_52%]" />
          <motion.div style={{ opacity: dark }} className="absolute inset-0 bg-[radial-gradient(80%_70%_at_50%_60%,rgb(15_22_18/.12),rgb(15_22_18/.72))]" />
        </motion.div>
        <motion.div style={{ opacity: intro, y: lift, pointerEvents: pe }} className="absolute inset-0 flex flex-col items-center justify-between px-5 pt-[13svh] pb-[calc(168px+env(safe-area-inset-bottom))] text-center text-white md:pb-14">
          <div><h1 className="neon neon-on text-[clamp(96px,21vw,300px)]"><span className="sr-only">Dam’Oui, restaurant à Saint-Pierre-Quiberon</span><span aria-hidden>Dam’oui</span></h1></div>
          <div className="flex flex-col items-center gap-6">
            <p className="max-w-[30ch] text-[clamp(19px,2vw,25px)] leading-snug font-medium [text-shadow:0_1px_18px_rgb(0_0_0/.6)]">{tagline}</p>
            <div className="flex flex-wrap justify-center gap-2.5 max-md:[&_.btn]:px-4 max-md:[&_.btn]:text-[15px]">
              <Link href={href(lang, '/reserver')} className="btn btn-red">{t('Réserver une table', 'Book a table')}</Link>
              <Link href={href(lang, '/commander')} className="btn bg-white text-ink hover:bg-plaster">{t('Commander à emporter', 'Order takeaway')}</Link>
            </div>
          </div>
        </motion.div>
        <motion.div aria-hidden style={{ y: vine }} className="pointer-events-none absolute inset-x-0 top-0">
          <Ivy seed={3} length={300} className="absolute top-0 left-[1%] w-[70px] md:w-[100px]" /><Ivy seed={8} length={210} className="absolute top-0 left-[7%] hidden w-[90px] md:block" />
          <Ivy seed={5} length={170} className="absolute top-0 left-[38%] hidden w-[86px] md:block" /><Ivy seed={11} length={250} className="absolute top-0 right-[2%] w-[70px] md:w-[96px]" />
        </motion.div>
        <motion.div style={{ opacity: text, y: rise }} className="absolute inset-x-6 top-[53%] md:inset-x-auto md:top-1/2 md:right-[7%] md:left-[52%] md:-translate-y-1/2">
          <h2 className="text-[clamp(32px,4.6vw,68px)]">{t('Un chef d’ici, des saveurs d’ailleurs.', 'A local chef, flavours from elsewhere.')}</h2>
          <p className="mt-4 max-w-[52ch] text-[16px] text-ink-soft md:mt-7 md:text-[19px]">{story}</p>
          <Link href={href(lang, '/carte')} className="btn btn-line mt-5 md:mt-8">{t('Voir la carte', 'See the menu')}</Link>
        </motion.div>
      </div>
    </section>
  )
}
