'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { euro, type Lang, type OrderItem, type OrderStatus } from '@/lib/types'
import { href, tr } from '@/lib/i18n'
import { api } from '@/lib/client'
import { I, Icon } from './site-chrome'
type T = { number: number; status: OrderStatus; slot_at: string; total_cents: number; discount_cents: number; payment_method: string; payment_status: string; items: OrderItem[]; name: string }
const ORDER: OrderStatus[] = ['new', 'accepted', 'preparing', 'ready', 'collected']
export function Tracker({ token, lang, phone }: { token: string; lang: Lang; phone: string }) {
  const t = tr(lang), [o, set] = useState<T | null>(null), [err, setErr] = useState(''), [perm, setPerm] = useState('default'), prev = useRef<string | null>(null)
  useEffect(() => { if ('Notification' in window) setPerm(Notification.permission); else setPerm('denied') }, [])
  useEffect(() => {
    let on = true
    const f = () => api<T>('/api/orders/' + token).then(d => { if (!on) return; setErr(''); set(d)
      if (prev.current && prev.current !== d.status && d.status === 'ready') { navigator.vibrate?.([200, 100, 200]); try { if (Notification.permission === 'granted') new Notification(t('Votre commande est prête', 'Your order is ready'), { body: `Dam’Oui, n° ${d.number}` }) } catch {} }
      prev.current = d.status }).catch(e => on && setErr(e.message))
    f(); const i = setInterval(f, 8000); return () => { on = false; clearInterval(i) }
  }, [token]) // eslint-disable-line
  if (!o) return <p className="py-20 text-[19px]">{err || t('Chargement de votre commande…', 'Loading your order…')}</p>
  const step = ORDER.indexOf(o.status), when = new Date(o.slot_at), time = when.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }), day = when.toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
  const H: Record<OrderStatus, string> = { pending_payment: t('Paiement en attente', 'Payment pending'), new: t('Commande bien reçue', 'Order received'), accepted: t('La cuisine a accepté', 'The kitchen accepted'), preparing: t('Ça chauffe en cuisine', 'It’s cooking'), ready: t('C’est prêt !', 'It’s ready!'), collected: t('Bon appétit', 'Enjoy your meal'), cancelled: t('Commande annulée', 'Order cancelled') }
  return (
    <div className="grid gap-12 md:grid-cols-[1.2fr_1fr] md:gap-20">
      <div>
        <h1 aria-live="polite" className="text-[clamp(42px,7vw,92px)]">{H[o.status]}</h1><p className="mt-4 text-[19px] text-ink-soft">{t('Commande n° ', 'Order no. ')}<strong className="num text-ink">{o.number}</strong>{o.status !== 'cancelled' && <>, {t('retrait ', 'pick-up ')}{day} {t('à', 'at')} <strong className="num text-ink">{time}</strong></>}</p>
        {step >= 0 && <ol className="mt-10 space-y-0">{[t('Reçue', 'Received'), t('Acceptée', 'Accepted'), t('En préparation', 'Being prepared'), t('Prête', 'Ready'), t('Remise', 'Collected')].map((l, i) => <li key={l} aria-current={i === step ? 'step' : undefined} className="relative flex items-center gap-4 pb-6 last:pb-0">{i < 4 && <span className={`absolute top-9 bottom-0 left-[17px] w-0.5 ${i < step ? 'bg-ivy' : 'bg-ink/20'}`} />}<motion.span animate={{ scale: i === step ? 1.15 : 1 }} className={`relative grid size-9 shrink-0 place-items-center rounded-full ${i <= step ? i === step ? 'bg-neon text-white' : 'bg-ivy text-white' : 'border-2 border-ink/25'}`}>{i < step && <Icon d={I.check} size={18} />}</motion.span><span className={`text-[19px] ${i === step ? 'font-semibold' : i < step ? '' : 'text-ink-soft'}`}>{l}</span></li>)}</ol>}
        {o.status === 'pending_payment' && <button className="btn btn-red mt-8" onClick={() => api<{ pay: string }>('/api/orders/' + token, {}).then(r => { location.href = r.pay }).catch(e => setErr(e.message))}>{t('Reprendre le paiement', 'Resume payment')}</button>}
        {step >= 0 && step < 3 && perm === 'default' && <button className="btn btn-line mt-8" onClick={() => Notification.requestPermission().then(setPerm)}>{t('Me prévenir quand c’est prêt', 'Notify me when it’s ready')}</button>}
        {step >= 0 && step < 3 && perm === 'granted' && <p className="mt-8 text-ink-soft">{t('Gardez cette page ouverte : nous vous prévenons ici, et par e-mail.', 'Keep this page open: we’ll notify you here and by e-mail.')}</p>}
        {err && <p role="alert" className="mt-4 text-neon">{err}</p>}
      </div>
      <div className="self-start rounded-[24px] bg-paper p-7"><h2 className="text-[26px]">{t('Votre commande', 'Your order')}</h2><ul className="mt-4 space-y-3">{o.items.map((i, k) => <li key={k} className="flex justify-between gap-4"><span><span className="num font-semibold">{i.qty} × </span>{i.name}{(i.options.length > 0 || i.note) && <span className="block text-[15px] text-ink-soft">{[...i.options, i.note].filter(Boolean).join(', ')}</span>}</span><span className="num">{euro(i.qty * i.unit_cents, lang)}</span></li>)}</ul>
        <p className="num mt-5 flex justify-between border-t border-ink/15 pt-4 text-[19px] font-semibold"><span>Total</span><span>{euro(o.total_cents, lang)}</span></p><p className="mt-1 text-[15px] text-ink-soft">{o.payment_status === 'paid' ? t('Payée', 'Paid') : o.payment_status.includes('refunded') ? t('Remboursée', 'Refunded') : o.payment_method === 'onsite' ? t('À régler sur place', 'To be paid on site') : ''}</p>
        <p className="mt-6">{t('Une question ? ', 'A question? ')}<a className="link" href={'tel:' + phone.replace(/\s/g, '')}>{phone}</a></p><Link className="link mt-3 inline-block" href={href(lang, '/commander')}>{t('Repasser commande', 'Order again')}</Link></div>
    </div>
  )
}
