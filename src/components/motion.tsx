'use client'
import { useRef, type ReactNode } from 'react'
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'

const EASE = [.22, .8, .24, 1] as const
/** Un titre qui se lève ligne à ligne, comme une carte que l'on ouvre. */
export function Rise({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 1.1, delay, ease: EASE }}>{children}</motion.div>
}
export function Words({ text, className = '', delay = 0 }: { text: string; className?: string; delay?: number }) {
  return (
    <motion.span className={className} initial="off" whileInView="on" viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ staggerChildren: .055, delayChildren: delay }}>
      <span className="sr-only">{text}</span>
      {text.split(' ').map((w, i) => <span key={i} aria-hidden className="-mb-[.18em] inline-block overflow-hidden pb-[.18em] align-bottom"><motion.span className="inline-block" variants={{ off: { y: '112%', rotate: 4 }, on: { y: 0, rotate: 0, transition: { duration: 1, ease: EASE } } }}>{w}</motion.span>{' '}</span>).flatMap((e, i) => i ? [' ', e] : [e])}
    </motion.span>
  )
}
/** L'image se découvre de bas en haut dans l'arche, puis glisse légèrement au défilement. */
export function Unveil({ children, className = '', depth = 40, arch = false, delay = 0 }: { children: ReactNode; className?: string; depth?: number; arch?: boolean; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null), still = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [depth, -depth])
  const r = arch ? '999px 999px 0px 0px' : '18px 18px 18px 18px'
  return (
    <motion.div ref={ref} style={{ y }} className={className} initial="off" whileInView="on" viewport={{ once: true, amount: .15 }}>
      <motion.div className="relative h-full w-full overflow-hidden" variants={{ off: { clipPath: `inset(100% 0% 0% 0% round ${r})` }, on: { clipPath: `inset(0% 0% 0% 0% round ${r})`, transition: { duration: 1.5, delay, ease: EASE } } }}>
        <motion.div className="absolute inset-0" variants={{ off: { scale: 1.3 }, on: { scale: 1, transition: { duration: 2, delay, ease: EASE } } }}>{children}</motion.div>
      </motion.div>
    </motion.div>
  )
}
/** Section du soir : une lueur de lampe suit le pointeur, et la suspension s'allume quand on arrive. */
export function LampLight({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null), still = useReducedMotion(), mx = useMotionValue(72), my = useMotionValue(12), x = useSpring(mx, { stiffness: 40, damping: 18 }), y = useSpring(my, { stiffness: 40, damping: 18 })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'start 15%'] })
  const on = useTransform(scrollYProgress, [0, .35, .42, .5, .6, 1], still ? [1, 1, 1, 1, 1, 1] : [0, 0, .7, .3, .9, 1])
  const glow = useMotionTemplate`radial-gradient(620px 520px at ${x}% ${y}%, rgb(255 176 92 / .30), rgb(255 160 80 / .08) 55%, transparent 75%)`
  return (
    <section ref={ref} className={`relative isolate overflow-hidden bg-walnut text-linen ${className}`} onPointerMove={e => { if (still || e.pointerType !== 'mouse') return; const b = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - b.left) / b.width * 100); my.set((e.clientY - b.top) / b.height * 100) }}>
      <motion.div aria-hidden style={{ background: glow, opacity: on }} className="absolute inset-0 -z-10" />
      <div aria-hidden className="lamp-sway pointer-events-none absolute -top-[4%] right-[-14%] -z-10 w-[86%] max-w-[760px] md:right-[2%] md:w-[42%]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/scene/lampe.webp" alt="" loading="lazy" width={739} height={506} className="w-full brightness-[.22] saturate-50" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <motion.img src="/scene/lampe.webp" alt="" loading="lazy" width={739} height={506} style={{ opacity: on }} className="absolute inset-0 w-full" />
      </div>
      {children}
    </section>
  )
}
