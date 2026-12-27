'use client'
import { useEffect, useRef, useState } from 'react'
import { I, Icon } from '@/components/site-chrome'
import type { ModeName, Order } from '@/lib/types'
import type { Act, Sync } from './use-live'
export { I, Icon }
export const clock = (d: string | Date) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
export const parisDay = (d: string | number | Date = Date.now()) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })
export const niceDay = (d: string, o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(d + 'T12:00Z').toLocaleDateString('fr-FR', o)
export const plusDays = (d: string, n: number) => new Date(Date.parse(d + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10)

export function Modal({ open, close, title, children, wide, dark }: { open: boolean; close: () => void; title: string; children: React.ReactNode; wide?: boolean; dark?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  return <dialog ref={ref} onClose={close} onClick={e => e.target === ref.current && close()} aria-label={title} className={`m-0 mt-auto max-h-[94svh] w-full max-w-none overflow-y-auto rounded-t-[22px] p-0 sm:m-auto sm:rounded-[22px] ${wide ? 'sm:w-[min(980px,95vw)]' : 'sm:w-[min(540px,94vw)]'} ${dark ? 'bg-[#1d2a23] text-white' : 'bg-white text-ink'}`}>{open && <><div className={`sticky top-0 z-10 flex items-center justify-between gap-4 border-b px-5 py-3 ${dark ? 'border-white/15 bg-[#1d2a23]' : 'border-ink/12 bg-white'}`}><h2 className="font-sans! text-[21px] font-bold tracking-normal">{title}</h2><button onClick={close} aria-label="Fermer" className="grid size-12 shrink-0 place-items-center rounded-full hover:bg-current/10"><Icon d={I.x} /></button></div><div className="p-5 pb-[max(20px,env(safe-area-inset-bottom))]">{children}</div></>}</dialog>
}
export function SyncBadge({ sync, pending, dark }: { sync: Sync; pending: number; dark?: boolean }) {
  const m = { ok: ['À jour', 'bg-[#1f8f4d]'], sending: [`Envoi en cours (${pending})`, 'bg-[#c26a00]'], offline: [pending ? `Hors ligne, ${pending} action${pending > 1 ? 's' : ''} en attente` : 'Hors ligne', 'bg-[#c4291c]'] }[sync]
  return <span role="status" className={`inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-[15px] font-semibold ${sync === 'offline' ? 'bg-[#c4291c] text-white' : dark ? 'bg-white/12' : 'bg-ink/8'}`}><span className={`size-2.5 rounded-full ${sync === 'offline' ? 'bg-white' : m[1]}`} />{m[0]}</span>
}
export const Toast = ({ t }: { t: { text: string; bad?: boolean } | null }) => <div aria-live="assertive" className="pointer-events-none fixed inset-x-4 bottom-24 z-[60] flex justify-center">{t && <p className={`rounded-2xl px-6 py-4 text-[18px] font-semibold text-white shadow-2xl ${t.bad ? 'bg-[#b3261a]' : 'bg-[#1c6b3d]'}`}>{t.text}</p>}</div>
export const MODES: [ModeName, string, string][] = [['normal', 'Service normal', '#1f8f4d'], ['busy', 'Forte affluence', '#c26a00'], ['saturated', 'Service saturé', '#c4291c'], ['suspended', 'Click & Collect suspendu', '#5b6560']]
type Collect = { mode: ModeName; paused: boolean; enabled: boolean; modes: Record<ModeName, { prep: number; perSlot: number; hideHeavy: boolean }> }
/** Régulation de la charge : quatre modes et l'arrêt d'urgence. */
export function LoadControl({ c, act, dark }: { c: Collect; act: Act; dark?: boolean }) {
  const [open, set] = useState(false), m = MODES.find(x => x[0] === c.mode)!, stop = c.paused || c.mode === 'suspended'
  return <>
    <button onClick={() => set(true)} className={`inline-flex min-h-12 items-center gap-2.5 rounded-xl px-4 text-[17px] font-bold ${dark ? 'bg-white/12 hover:bg-white/20' : 'bg-white shadow-sm ring-1 ring-ink/12 hover:bg-ink/5'}`}><span className="size-3.5 rounded-full" style={{ background: stop ? '#ff5a4a' : m[2] }} />{c.paused ? 'Commandes arrêtées' : m[1]}</button>
    <Modal open={open} close={() => set(false)} title="Rythme des commandes en ligne" dark={dark}>
      <div className="grid gap-3">{MODES.map(([k, l, col]) => { const x = c.modes[k]; return <button key={k} aria-pressed={c.mode === k} onClick={() => act('collect.mode', { mode: k }, { ok: l }).then(() => set(false))} className={`flex min-h-[68px] items-center gap-4 rounded-2xl border-2 px-5 text-left ${c.mode === k ? 'border-current' : 'border-current/20 hover:border-current/50'}`}><span className="size-5 shrink-0 rounded-full" style={{ background: col }} /><span><span className="block text-[19px] font-bold">{l}</span><span className="block text-[15px] opacity-75">{k === 'suspended' ? 'Aucune nouvelle commande' : `${x.prep} min de délai, ${x.perSlot} commandes par créneau${x.hideHeavy ? ', plats longs retirés' : ''}`}</span></span></button> })}</div>
      <button onClick={() => act('collect.pause', { paused: !c.paused }, { ok: c.paused ? 'Commandes rouvertes' : 'Nouvelles commandes arrêtées' }).then(() => set(false))} className={`mt-5 min-h-[76px] w-full rounded-2xl px-4 text-[20px] font-bold text-white ${c.paused ? 'bg-[#1c7a42]' : 'bg-[#c4291c]'}`}>{c.paused ? 'Rouvrir les commandes' : 'Arrêter les nouvelles commandes'}</button>
      <p className="mt-3 text-[15px] opacity-75">Les commandes déjà reçues ne sont jamais annulées.</p>
    </Modal>
  </>
}
type Msg = { id: number; from_role: 'salle' | 'cuisine'; text: string; staff_name: string; created_at: string }
export function Messages({ list, me, act }: { list: Msg[]; me: 'salle' | 'cuisine'; act: Act }) {
  const inc = list.filter(m => m.from_role !== me)
  return inc.length ? <div className="grid gap-2">{inc.map(m => <div key={m.id} role="alert" className="flex items-center justify-between gap-4 rounded-2xl bg-[#ffd54a] px-5 py-3 text-ink"><p className="text-[20px] font-bold">{m.from_role === 'cuisine' ? 'Cuisine' : 'Salle'} : {m.text} <span className="text-[15px] font-medium">{clock(m.created_at)}</span></p><button onClick={() => act('message.ack', { id: m.id }, { queue: true, patch: s => ({ ...s, messages: s.messages.filter((x: Msg) => x.id !== m.id) }) })} className="min-h-12 rounded-xl bg-ink px-6 text-[18px] font-bold text-white">Vu</button></div>)}</div> : null
}
export function MessageButton({ me, act, dark }: { me: 'salle' | 'cuisine'; act: Act; dark?: boolean }) {
  const [open, set] = useState(false), P = me === 'cuisine' ? ['Commande à emporter au passe', 'Venez en cuisine', 'On ralentit, 10 minutes', 'Plat en rupture, voir la liste'] : ['Client à emporter arrivé', 'Allergie à une table, venez voir', 'Groupe installé', 'On accélère, clients pressés']
  return <><button onClick={() => set(true)} className={`min-h-12 rounded-xl px-4 text-[17px] font-bold ${dark ? 'bg-white/12 hover:bg-white/20' : 'bg-white shadow-sm ring-1 ring-ink/12 hover:bg-ink/5'}`}>{me === 'cuisine' ? 'Appeler la salle' : 'Prévenir la cuisine'}</button>
    <Modal open={open} close={() => set(false)} title={me === 'cuisine' ? 'Message à la salle' : 'Message à la cuisine'} dark={dark}><div className="grid gap-3">{P.map(t => <button key={t} onClick={() => { act('message.send', { from: me, text: t }, { ok: 'Message envoyé' }); set(false) }} className="min-h-[64px] rounded-2xl border-2 border-current/25 px-5 text-left text-[19px] font-bold hover:border-current">{t}</button>)}</div></Modal></>
}
export type Stock = { id: number; name_fr: string; available: boolean; takeaway: boolean; category: string }
export function StockModal({ list, open, close, act, dark }: { list: Stock[]; open: boolean; close: () => void; act: Act; dark?: boolean }) {
  return <Modal open={open} close={close} title="Plats disponibles" wide dark={dark}><p className="mb-4 opacity-80">Touchez un plat épuisé : il disparaît aussitôt de la vente en ligne.</p>{[...new Set(list.map(p => p.category))].map(c => <section key={c} className="mb-6"><h3 className="font-sans! mb-2 text-[17px] font-bold opacity-75">{c}</h3><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{list.filter(p => p.category === c).map(p => <button key={p.id} role="switch" aria-checked={p.available} onClick={() => act('product.available', { id: p.id, available: !p.available }, { patch: s => ({ ...s, products: s.products.map((x: Stock) => x.id === p.id ? { ...x, available: !p.available } : x) }) })} className={`flex min-h-[64px] items-center justify-between gap-3 rounded-2xl px-4 text-left text-[18px] font-bold ${p.available ? 'bg-current/10' : 'bg-[#c4291c] text-white'}`}><span>{p.name_fr}</span><span className="shrink-0 text-[15px]">{p.available ? 'Disponible' : 'Épuisé'}</span></button>)}</div></section>)}</Modal>
}
/** Ticket imprimable (imprimante du navigateur ou thermique 80 mm). */
export function printTicket(o: Order) {
  const w = open('', '_blank', 'width=380,height=640'); if (!w) return false
  const d = w.document, el = (t: string, s: string, css = '') => { const n = d.createElement(t); n.textContent = s; n.style.cssText = css; d.body.append(n) }
  d.title = 'Commande ' + o.number; d.body.style.cssText = 'font:16px monospace;width:72mm;margin:0 auto;padding:4mm 0'
  el('div', 'N° ' + o.number, 'font-size:34px;font-weight:bold'); el('div', 'Retrait ' + clock(o.slot_at), 'font-size:24px;font-weight:bold'); el('div', o.name); el('hr', '')
  for (const i of o.items) { el('div', `${i.qty} x ${i.name}`, 'font-size:19px;font-weight:bold;margin-top:8px'); for (const x of [...i.options, i.note].filter(Boolean)) el('div', '  + ' + x) }
  if (o.allergies) el('div', 'ALLERGIE : ' + o.allergies, 'border:3px solid;padding:6px;margin-top:12px;font-weight:bold;font-size:19px'); if (o.notes) el('div', 'Note : ' + o.notes, 'margin-top:8px')
  el('hr', ''); el('div', o.payment_status === 'paid' ? 'PAYÉE' : 'À ENCAISSER : ' + (o.total_cents / 100).toFixed(2).replace('.', ',') + ' €', 'font-weight:bold'); el('div', 'Bon de préparation, sans valeur de ticket de caisse', 'font-size:11px;margin-top:8px')
  w.focus(); setTimeout(() => { w.print(); w.close() }, 250); return true
}
