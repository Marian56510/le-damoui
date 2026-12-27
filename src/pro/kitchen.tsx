'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ModeName, Order, OrderStatus } from '@/lib/types'
import { signOut, useLive, useNow, type Act } from './use-live'
import { clock, I, Icon, LoadControl, MessageButton, Messages, Modal, parisDay, printTicket, StockModal, SyncBadge, Toast, type Stock } from './ui'

type State = { rev: number; now: string; orders: Order[]; messages: never[]; products: Stock[]; covers: number; collect: { mode: ModeName; paused: boolean; enabled: boolean; modes: Record<ModeName, { prep: number; perSlot: number; hideHeavy: boolean }> } }
const NEXT: Partial<Record<OrderStatus, [OrderStatus, string, string]>> = { new: ['accepted', 'Accepter', '#ffffff'], accepted: ['preparing', 'Commencer', '#ffd54a'], preparing: ['ready', 'Commande prête', '#4fd37e'], ready: ['collected', 'Remise au client', '#4fd37e'] }
const BACK: Partial<Record<OrderStatus, OrderStatus>> = { accepted: 'new', preparing: 'accepted', ready: 'preparing', collected: 'ready' }
const LABEL: Record<OrderStatus, string> = { pending_payment: 'Paiement', new: 'Nouvelle', accepted: 'Acceptée', preparing: 'En préparation', ready: 'Prête', collected: 'Remise', cancelled: 'Annulée' }
const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

export function Kitchen({ me }: { me: { id: number; name: string; role: string } }) {
  const now = useNow(), day = now ? parisDay(now) : parisDay(), { state: s, act, sync, pending, toast, say } = useLive<State>('kitchen', day, me.id)
  const [on, setOn] = useState(false), [mute, setMute] = useState(false), [stock, setStock] = useState(false), [hist, setHist] = useState(false), [cancel, setCancel] = useState<Order | null>(null), ctx = useRef<AudioContext | null>(null)
  const prep = s?.collect.modes[s.collect.mode]?.prep || 20
  const { live, later, ready, done } = useMemo(() => {
    const o = s?.orders ?? [], lim = now + (prep + 30) * 6e4, a = o.filter(x => ['new', 'accepted', 'preparing'].includes(x.status)).sort((x, y) => +new Date(x.slot_at) - +new Date(y.slot_at) || x.number - y.number)
    const isLater = (x: Order) => x.status === 'accepted' && +new Date(x.slot_at) > lim
    return { live: a.filter(x => !isLater(x)), later: a.filter(isLater), ready: o.filter(x => x.status === 'ready'), done: o.filter(x => ['collected', 'cancelled'].includes(x.status)).sort((x, y) => y.number - x.number) }
  }, [s, now, prep])
  const fresh = live.filter(o => o.status === 'new').length
  useEffect(() => {
    if (!on || mute || !fresh) return
    const ring = () => { const c = ctx.current; if (!c) return; [0, .22, .44].forEach((t, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = [784, 988, 1319][i]; o.type = 'triangle'; g.gain.setValueAtTime(0, c.currentTime + t); g.gain.linearRampToValueAtTime(.7, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + .5); o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + .55) }) }
    ring(); const i = setInterval(ring, 7000); return () => clearInterval(i)
  }, [on, mute, fresh])
  useEffect(() => { if (!on) return; let l: WakeLockSentinel | null = null; const f = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then(x => { l = x }).catch(() => {}) }; f(); document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); l?.release() } }, [on])
  const move = (o: Order, to: OrderStatus, back = false) => act('order.status', { id: o.id, to, back }, { queue: true, patch: st => ({ ...st, orders: st.orders.map((x: Order) => x.id === o.id ? { ...x, status: to, ...(to === 'preparing' && !back ? { preparing_at: new Date().toISOString() } : {}), ...(to === 'ready' && !back ? { ready_at: new Date().toISOString() } : {}) } : x) }) })

  if (!on) return <main className="grid min-h-svh place-items-center bg-[#0f1713] p-6 text-center text-white"><div><h1 className="text-[clamp(44px,8vw,80px)]">Cuisine</h1><p className="mt-3 text-[20px] text-white/75">Bonjour {me.name}. {s ? `${live.length + later.length} commande${live.length + later.length > 1 ? 's' : ''} à préparer.` : ''}</p><button onClick={() => { ctx.current = new AudioContext(); ctx.current.resume(); setOn(true) }} className="mt-9 min-h-[92px] rounded-[26px] bg-[#4fd37e] px-14 text-[28px] font-bold text-ink">Démarrer le service</button><p className="mt-5 text-white/65">Active la sonnerie et garde l’écran allumé.</p><button onClick={signOut} className="mt-10 min-h-12 px-4 text-white/70 underline">Se déconnecter</button></div></main>
  const K = 'inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/12 px-4 text-[17px] font-bold hover:bg-white/20'
  return (
    <main className="min-h-svh bg-[#0f1713] pb-10 text-white">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-white/12 bg-[#0f1713]/95 px-4 py-3 backdrop-blur">
        <h1 className="num font-sans! mr-1 text-[34px] font-bold tracking-normal">{now ? clock(new Date(now)) : ''}</h1><SyncBadge sync={sync} pending={pending} dark />
        <div className="ml-auto flex flex-wrap gap-2">{s && <LoadControl c={s.collect} act={act} dark />}<button className={K} onClick={() => setStock(true)}>Plats épuisés{s && s.products.some(p => !p.available) ? ` (${s.products.filter(p => !p.available).length})` : ''}</button><MessageButton me="cuisine" act={act} dark /><button className={K} onClick={() => setHist(true)}>Historique</button><button className={K} aria-pressed={mute} onClick={() => setMute(!mute)}>{mute ? 'Son coupé' : 'Son activé'}</button></div>
      </header>
      <div className="space-y-4 p-4">
        {sync === 'offline' && <p className="rounded-2xl bg-[#c4291c] p-4 text-[20px] font-bold">Connexion perdue. Continuez : vos actions partiront au retour du réseau. Les nouvelles commandes n’arrivent plus ici pour le moment.</p>}
        {s && <Messages list={s.messages} me="cuisine" act={act} />}
        {!s ? <p className="py-24 text-center text-[24px]">Chargement des commandes…</p> : !live.length ? <div className="grid min-h-[32svh] place-items-center text-center"><div><p className="text-[44px]" style={{ fontFamily: 'var(--font-display)' }}>Rien à préparer</p><p className="mt-3 text-[20px] text-white/75">{s.covers > 0 ? `${s.covers} couverts réservés en salle aujourd’hui.` : 'La prochaine commande sonnera ici.'}</p></div></div>
          : <section aria-label="Commandes à préparer" className="grid items-start gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))]">{live.map(o => <Ticket key={o.id} o={o} now={now} prep={prep} move={move} cancel={() => setCancel(o)} say={say} />)}</section>}
        {later.length > 0 && <section><h2 className="font-sans! mt-6 mb-3 text-[22px] font-bold tracking-normal text-white/80">Programmées pour plus tard</h2><div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">{later.map(o => <div key={o.id} className="rounded-2xl bg-white/10 p-4"><p className="num flex justify-between text-[22px] font-bold"><span>n° {o.number}</span><span>{parisDay(o.slot_at) !== day ? new Date(o.slot_at).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'Europe/Paris' }) + ' ' : ''}{clock(o.slot_at)}</span></p>{o.allergies && <p className="mt-1.5 rounded-lg bg-[#c4291c] px-2.5 py-1 font-bold">Allergie : {o.allergies}</p>}<ul className="mt-1 text-white/80">{o.items.map((i, k) => <li key={k}>{i.qty} {i.name}{(i.options.length > 0 || i.note) && <span className="block pl-4 text-[15px]">{[...i.options, i.note].filter(Boolean).join(', ')}</span>}</li>)}</ul><button onClick={() => move(o, 'preparing')} className="mt-3 min-h-12 w-full rounded-xl bg-white/15 font-bold hover:bg-white/25">Commencer maintenant</button></div>)}</div></section>}
        {ready.length > 0 && <section><h2 className="font-sans! mt-6 mb-3 text-[22px] font-bold tracking-normal text-[#7fe5a3]">Prêtes, en attente du client</h2><div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">{ready.map(o => <div key={o.id} className="flex flex-col rounded-2xl bg-[#1c5a37] p-4"><p className="num flex justify-between text-[24px] font-bold"><span>n° {o.number}</span><span>{clock(o.slot_at)}</span></p><p className="text-[18px]">{o.name}</p><div className="mt-3 flex gap-2"><button onClick={() => move(o, 'collected')} className="min-h-14 grow rounded-xl bg-white text-[18px] font-bold text-ink">Remise au client</button><button aria-label="Revenir en préparation" onClick={() => move(o, 'preparing', true)} className="grid size-14 place-items-center rounded-xl bg-white/15"><Icon d={I.undo} /></button></div></div>)}</div></section>}
      </div>
      {s && <StockModal list={s.products} open={stock} close={() => setStock(false)} act={act} dark />}
      <Modal open={hist} close={() => setHist(false)} title="Commandes terminées" wide dark>{done.length ? <ul className="divide-y divide-white/15">{done.map(o => <li key={o.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3"><span className="num text-[20px] font-bold">n° {o.number}</span><span className="num">{clock(o.slot_at)}</span><span className="grow basis-60 text-white/80">{o.name}, {o.items.map(i => `${i.qty} ${i.name}`).join(', ')}</span><span className="font-bold">{LABEL[o.status]}</span>{o.status === 'collected' && <button onClick={() => move(o, 'ready', true)} className="min-h-12 rounded-xl bg-white/15 px-4 font-bold">Rouvrir</button>}</li>)}</ul> : <p>Aucune commande terminée sur les 12 dernières heures.</p>}<button onClick={signOut} className="mt-6 min-h-12 underline">Se déconnecter</button></Modal>
      <Modal open={!!cancel} close={() => setCancel(null)} title={`Annuler la commande n° ${cancel?.number} ?`} dark>{cancel && <CancelForm o={cancel} act={act} close={() => setCancel(null)} />}</Modal>
      <Toast t={toast} />
    </main>
  )
}
export function CancelForm({ o, act, close }: { o: Order; act: Act; close: () => void }) {
  return <><p className="text-[18px]">{o.name} recevra un e-mail avec le motif.{o.payment_method === 'online' && o.payment_status === 'paid' ? ' La commande est payée : un responsable devra la rembourser dans Gestion, Commandes.' : ''}</p><div className="mt-4 grid gap-3">{['Produit épuisé', 'Cuisine saturée', 'À la demande du client'].map(r => <button key={r} onClick={async () => { await act('order.cancel', { id: o.id, reason: r }, { ok: 'Commande annulée' }); close() }} className="min-h-[60px] rounded-2xl bg-[#c4291c] px-5 text-left text-[18px] font-bold text-white">{r}</button>)}<button onClick={close} className="min-h-[60px] rounded-2xl border-2 border-current/30 text-[18px] font-bold">Garder la commande</button></div></>
}
function Ticket({ o, now, prep, move, cancel, say }: { o: Order; now: number; prep: number; move: (o: Order, to: OrderStatus, back?: boolean) => void; cancel: () => void; say: (t: string, b?: boolean) => void }) {
  const left = Math.round((+new Date(o.slot_at) - now) / 6e4), late = left < 0, soon = !late && left <= Math.max(10, Math.round(prep / 2)), n = NEXT[o.status]!, back = BACK[o.status]
  const head = late ? '#c4291c' : soon ? '#ad5d00' : '#2f5f45'
  return (
    <article aria-label={`Commande ${o.number}`} className={`overflow-hidden rounded-[20px] bg-white text-ink ${o.status === 'new' ? 'ring-[5px] ring-white/50 [animation:pulse-ring_1.2s_infinite]' : ''}`}>
      <div style={{ background: head }} className="px-4 py-3 text-white"><div className="num flex items-baseline justify-between"><span className="text-[40px] leading-none font-bold">{o.number}</span><span className="text-[40px] leading-none font-bold">{clock(o.slot_at)}</span></div><p className="num mt-1.5 flex justify-between text-[18px] font-bold"><span>{LABEL[o.status]}</span><span>{late ? `En retard de ${-left} min` : left > 120 ? `Dans ${Math.floor(left / 60)} h ${String(left % 60).padStart(2, '0')}` : `Dans ${left} min`}</span></p></div>
      <div className="p-4">
        {o.allergies && <p className="mb-3 flex gap-2 rounded-xl bg-[#c4291c] p-3 text-[20px] leading-tight font-bold text-white"><Icon d={I.alert} />Allergie : {o.allergies}</p>}
        <ul className="space-y-3">{o.items.map((i, k) => <li key={k} className="flex gap-3"><span className="num text-[28px] leading-[1.1] font-bold">{i.qty}×</span><span><span className="block text-[25px] leading-[1.15] font-bold">{i.name}</span>{i.options.map(x => <span key={x} className="block text-[20px] leading-snug">{x}</span>)}{i.note && <span className="mt-1 block rounded-lg bg-[#ffe9a3] px-2 py-1 text-[20px] leading-snug font-bold">{i.note}</span>}</span></li>)}</ul>
        {o.notes && <p className="mt-3 rounded-xl bg-[#ffe9a3] p-3 text-[18px] font-bold">{o.notes}</p>}
        <p className="num mt-4 flex justify-between text-[16px] text-ink-soft"><span>{o.name}, reçue à {clock(o.received_at ?? o.created_at)}</span><span className="font-bold text-ink">{o.preparing_at ? 'Préparation ' + mmss(now - +new Date(o.preparing_at)) : 'Attente ' + mmss(now - +new Date(o.received_at ?? o.created_at))}</span></p>
        <button onClick={() => move(o, n[0])} style={{ background: n[0] === 'accepted' ? '#17221c' : n[2], color: n[0] === 'accepted' ? '#fff' : '#17221c' }} className="mt-3 min-h-[84px] w-full rounded-2xl text-[27px] font-bold active:scale-[.98]">{n[1]}</button>
        <div className="mt-2 flex gap-2">{back && <button onClick={() => move(o, back, true)} className="inline-flex min-h-12 grow items-center justify-center gap-2 rounded-xl bg-ink/8 font-semibold"><Icon d={I.undo} size={18} />Étape précédente</button>}<button aria-label="Imprimer le ticket" onClick={() => { if (!printTicket(o)) say('Autorisez les fenêtres pour imprimer.', true) }} className="grid min-h-12 w-14 place-items-center rounded-xl bg-ink/8"><Icon d={I.print} /></button><button onClick={cancel} className="min-h-12 grow rounded-xl bg-ink/8 font-semibold text-[#b3261a]">Annuler</button></div>
      </div>
    </article>
  )
}
