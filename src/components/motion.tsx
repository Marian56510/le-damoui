'use client'
import { useRef, type ReactNode } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { useStill } from './use-still'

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
export function Unveil({ children, className = '', depth = 40, arch = false, round = false, delay = 0 }: { children: ReactNode; className?: string; depth?: number; arch?: boolean; round?: boolean; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null), still = useStill()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [depth, -depth])
  const r = round ? '999px' : arch ? '999px 999px 0px 0px' : '18px 18px 18px 18px'
  return (
    <motion.div ref={ref} style={{ y }} className={className} initial="off" whileInView="on" viewport={{ once: true, amount: .15 }}>
      <motion.div className="relative h-full w-full overflow-hidden" variants={{ off: { clipPath: `inset(100% 0% 0% 0% round ${r})` }, on: { clipPath: `inset(0% 0% 0% 0% round ${r})`, transition: { duration: 1.5, delay, ease: EASE } } }}>
        <motion.div className="absolute inset-0" variants={{ off: { scale: 1.3 }, on: { scale: 1, transition: { duration: 2, delay, ease: EASE } } }}>{children}</motion.div>
      </motion.div>
    </motion.div>
  )
}
