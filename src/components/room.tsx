'use client'
import { useRef, type ReactNode } from 'react'
import { motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react'
import { useStill } from './use-still'

/* Les décors de la visite. Chaque section du site est un endroit de la même salle. */
const PLACES = { mur: ['mur', 'mur'], table: ['dessus', 'dessus-haut'], terrasse: ['terrasse', 'terrasse-haut'], banquette: ['banquette', 'banquette'], soir: ['large-soir', 'haut-soir'], salle: ['large-salle', 'haut-salle'] } as const
export type Place = keyof typeof PLACES
export function View({ place, className = '', eager = false }: { place: Place; className?: string; eager?: boolean }) {
  const [wide, tall] = PLACES[place]
  return (
    <picture>
      {wide !== tall && <source media="(min-aspect-ratio: 1/1)" srcSet={`/scene/${wide}.webp`} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/scene/${tall}.webp`} alt="" draggable={false} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} className={`absolute inset-0 h-full w-full object-cover ${className}`} />
    </picture>
  )
}
/** Le décor reste en place pendant que le contenu passe devant, et la lueur suit le pointeur. */
export function Room({ id, place, label, shade = '', className = '', children, decor }: { id?: string; place: Place; label?: string; shade?: string; className?: string; children: ReactNode; decor?: ReactNode }) {
  const ref = useRef<HTMLElement>(null), still = useStill(), mx = useMotionValue(70), my = useMotionValue(20), x = useSpring(mx, { stiffness: 40, damping: 18 }), y = useSpring(my, { stiffness: 40, damping: 18 })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] }), scale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [1.16, 1.02])
  const glow = useMotionTemplate`radial-gradient(560px 480px at ${x}% ${y}%, rgb(255 196 120 / .26), transparent 72%)`
  return (
    <section ref={ref} id={id} aria-labelledby={label} className={`relative isolate overflow-x-clip bg-walnut text-linen ${className}`} onPointerMove={e => { if (still || e.pointerType !== 'mouse') return; mx.set(e.clientX / innerWidth * 100); my.set(e.clientY / innerHeight * 100) }}>
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="sticky top-0 h-svh overflow-hidden">
          <motion.div style={{ scale }} className="absolute inset-0"><View place={place} /></motion.div>
          <div className={`absolute inset-0 ${shade}`} />
          <motion.div style={{ background: glow }} className="absolute inset-0 mix-blend-soft-light" />
          {decor}
        </div>
        <div className="absolute inset-x-0 top-0 h-[26svh] bg-gradient-to-b from-walnut to-transparent" /><div className="absolute inset-x-0 bottom-0 h-[26svh] bg-gradient-to-t from-walnut to-transparent" />
      </div>
      {children}
    </section>
  )
}
/** La suspension tressée : éteinte, elle s'allume quand on arrive dessous. */
export function Pendant({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null), still = useStill(), { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'start 20%'] })
  const on = useTransform(scrollYProgress, [0, .3, .38, .46, .56, .9], still ? [1, 1, 1, 1, 1, 1] : [0, 0, .7, .25, .85, 1])
  return (
    <div ref={ref} aria-hidden className={`pointer-events-none ${className}`}>
      <motion.div style={{ opacity: on }} className="absolute inset-[-55%] bg-[radial-gradient(closest-side,rgb(255_186_104/.42),rgb(255_170_90/.12)_55%,transparent)]" />
      <div className="lamp-sway relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/scene/suspension.webp" alt="" loading="lazy" width={1400} height={1000} className="w-full brightness-[.25] saturate-50" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <motion.img src="/scene/suspension.webp" alt="" loading="lazy" width={1400} height={1000} style={{ opacity: on }} className="absolute inset-0 w-full" />
      </div>
    </div>
  )
}
/** Le lierre qui tombe du plafond. */
export function Ivy({ className = '' }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/scene/lierre.webp" alt="" aria-hidden width={1200} height={434} loading="lazy" className={`ivy-sway pointer-events-none absolute max-w-none ivy-mask ${className}`} />
}
/** Dernière image : la salle allumée s'éteint au fil du défilement, l'enseigne reste. */
export function LastLight({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null), still = useStill(), { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const lit = useTransform(scrollYProgress, [0, .45, .5, .56, .62, .8], still ? [0, 0, 0, 0, 0, 0] : [1, 1, .4, .75, .25, 0])
  return (
    <footer ref={ref} className="no-print relative isolate flex min-h-[92svh] flex-col justify-end overflow-hidden bg-walnut pt-[34svh] pb-32 text-linen md:pb-12">
      <div aria-hidden className="absolute inset-0 -z-10"><View place="soir" className="brightness-[.62]" /><motion.div style={{ opacity: lit }} className="absolute inset-0"><View place="salle" /></motion.div>
        <div className="absolute inset-x-0 top-0 h-[34%] bg-gradient-to-b from-walnut to-transparent" /><div className="absolute inset-0 bg-gradient-to-t from-walnut via-walnut/82 to-transparent to-85%" /></div>
      {children}
    </footer>
  )
}
