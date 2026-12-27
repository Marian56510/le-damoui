'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { euro, type Category, type Lang, type Product } from '@/lib/types'
import { href, pick, tr } from '@/lib/i18n'
import { api, ApiError, newKey } from '@/lib/client'
import { CatNav, Diet, allergenText, useLive } from './menu-view'
import { I, Icon } from './site-chrome'

type Line = { key: string; product_id: number; qty: number; option_ids: number[]; note: string }
type Props = { lang: Lang; categories: Category[]; products: Product[]; min: number; onsite: boolean; online: boolean; upsell: boolean; phone: string }
const load = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') ?? d } catch { return d } }
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }

export function Qty({ n, set, min = 0, label }: { n: number; set: (n: number) => void; min?: number; label: string }) {
  return <div className="inline-flex items-center rounded-full border border-ink/30" role="group" aria-label={label}><button type="button" aria-label="−1" disabled={n <= min} onClick={() => set(n - 1)} className="grid size-11 place-items-center disabled:opacity-30"><Icon d={I.minus} size={18} /></button><span className="num min-w-6 text-center font-semibold" aria-live="polite">{n}</span><button type="button" aria-label="+1" disabled={n >= 20} onClick={() => set(n + 1)} className="grid size-11 place-items-center disabled:opacity-30"><Icon d={I.plus} size={18} /></button></div>
}

export function Shop({ lang, categories, products, min, onsite, online, upsell, phone }: Props) {
  const t = tr(lang), live = useLive(20000), [cart, setCart] = useState<Line[]>([]), [ready, setReady] = useState(false), [pickP, setPick] = useState<Product | null>(null), [open, setOpen] = useState(false)
  const history = useMemo(() => ready ? load<{ token: string; number: number; at: string }[]>('damoui-orders', []) : [], [ready])
  useEffect(() => { setCart(load<Line[]>('damoui-cart', []).filter(l => products.some(p => p.id === l.product_id))); setReady(true) }, [products])
  useEffect(() => { if (ready) save('damoui-cart', cart) }, [cart, ready])
  const byId = useMemo(() => new Map(products.map(p => [p.id, p])), [products])
  const off = (p: Product) => live ? live.off.includes(p.id) : !p.available
  const unit = (l: Line) => { const p = byId.get(l.product_id)!; return p.price_cents + p.groups.flatMap(g => g.options).filter(o => l.option_ids.includes(o.id)).reduce((n, o) => n + o.price_cents, 0) }
  const total = cart.reduce((n, l) => n + unit(l) * l.qty, 0), count = cart.reduce((n, l) => n + l.qty, 0)
  const add = (p: Product, option_ids: number[] = [], qty = 1, note = '') => setCart(c => { const key = [p.id, [...option_ids].sort().join('.'), note].join('|'), ex = c.find(l => l.key === key); return ex ? c.map(l => l === ex ? { ...l, qty: Math.min(20, l.qty + qty) } : l) : [...c, { key, product_id: p.id, qty, option_ids, note }] })
  const setQty = (key: string, qty: number) => setCart(c => qty < 1 ? c.filter(l => l.key !== key) : c.map(l => l.key === key ? { ...l, qty } : l))
  const cats = categories.filter(c => products.some(p => p.category_id === c.id)), closed = live && !live.open
  const checkout = { lang, cart, byId, unit, total, setQty, off, live, min, onsite, online, add, phone, extras: upsell ? products.filter(p => p.upsell && !p.groups.length && !off(p) && !cart.some(l => l.product_id === p.id)).slice(0, 3) : [], clear: () => setCart([]) }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div>
        {closed && <p role="status" className="mb-6 rounded-2xl bg-ink p-5 text-white">{live.paused ? t('Les commandes en ligne sont en pause pendant le service. Réessayez dans quelques minutes ou appelez-nous au ', 'Online orders are paused during service. Try again in a few minutes or call us on ') : t('La vente à emporter est fermée pour le moment. Appelez-nous au ', 'Takeaway is closed right now. Call us on ')}<a className="underline" href={'tel:' + phone.replace(/\s/g, '')}>{phone}</a>.</p>}
        {history.length > 0 && <p className="mb-6 text-[16px]">{t('Vos dernières commandes : ', 'Your recent orders: ')}{history.slice(0, 5).map((h, i) => <span key={h.token}>{i > 0 && ', '}<Link className="link font-medium" href={href(lang, '/commande/' + h.token)}>n° {h.number}</Link></span>)}</p>}
        <CatNav cats={cats} lang={lang} />
        {cats.map(c => <section key={c.id} id={'c-' + c.id} className="scroll-mt-[130px] pt-11"><h2 className="text-[clamp(28px,3.6vw,42px)]">{pick(c, 'name', lang)}</h2>
          <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">{products.filter(p => p.category_id === c.id).map(p => { const o = off(p); return (
            <li key={p.id} className="flex flex-col overflow-hidden rounded-[20px] bg-paper">
              {p.image_url && <div className={`relative aspect-[16/10] ${o ? 'opacity-60 grayscale' : ''}`}><Image src={p.image_url} alt="" fill sizes="(min-width:1024px) 380px, (min-width:640px) 45vw, 92vw" className="object-cover" /></div>}
              <div className="flex grow flex-col p-5"><h3 className="text-[22px] leading-tight">{pick(p, 'name', lang)}</h3><p className="mt-1.5 text-[16px] text-ink-soft">{pick(p, 'desc', lang)}</p><p className="mt-1.5"><Diet p={p} lang={lang} /></p>
                <div className="mt-auto flex items-center justify-between pt-4"><span className="num text-[18px] font-semibold">{euro(p.price_cents, lang)}</span><button disabled={o || !!closed} onClick={() => p.groups.length ? setPick(p) : add(p)} className="btn btn-ink !min-h-11 !px-5" aria-label={(o ? t('Épuisé : ', 'Sold out: ') : t('Ajouter ', 'Add ')) + pick(p, 'name', lang)}>{o ? t('Épuisé', 'Sold out') : p.groups.length ? t('Choisir', 'Choose') : t('Ajouter', 'Add')}</button></div></div>
            </li>) })}</ul></section>)}
      </div>
      <aside className="hidden lg:block"><div className="sticky top-[88px] max-h-[calc(100svh-104px)] overflow-y-auto rounded-[24px] bg-paper p-6"><Checkout {...checkout} /></div></aside>
      {count > 0 && <button onClick={() => setOpen(true)} className="btn btn-red fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 !min-h-[60px] justify-between shadow-2xl shadow-ink/40 lg:hidden"><span>{t('Voir mon panier', 'View basket')} ({count})</span><span className="num">{euro(total, lang)}</span></button>}
      <Sheet open={open} close={() => setOpen(false)} label={t('Mon panier', 'My basket')} lang={lang}><Checkout {...checkout} /></Sheet>
      <Sheet open={!!pickP} close={() => setPick(null)} label={pickP ? pick(pickP, 'name', lang) : ''} lang={lang}>{pickP && <Customize key={pickP.id} p={pickP} lang={lang} offOptions={live?.offOptions ?? []} done={(o, q, n) => { add(pickP, o, q, n); setPick(null) }} />}</Sheet>
    </div>
  )
}
export function Sheet({ open, close, label, children, lang = 'fr' }: { open: boolean; close: () => void; label: string; children: React.ReactNode; lang?: Lang }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  return (
    <dialog ref={ref} onClose={close} onClick={e => e.target === ref.current && close()} aria-label={label} className="m-0 mt-auto max-h-[92svh] w-full max-w-none overflow-y-auto rounded-t-[26px] bg-paper p-0 text-ink sm:m-auto sm:w-[min(560px,94vw)] sm:rounded-[26px]">
      {open && <div className="p-6 pb-[max(24px,env(safe-area-inset-bottom))]"><div className="float-right -mt-1 -mr-1"><button onClick={close} aria-label={tr(lang)('Fermer', 'Close')} className="grid size-11 place-items-center rounded-full hover:bg-ink/10"><Icon d={I.x} /></button></div>{children}</div>}
    </dialog>
  )
}
function Customize({ p, lang, offOptions, done }: { p: Product; lang: Lang; offOptions: number[]; done: (o: number[], q: number, n: string) => void }) {
  const t = tr(lang), [sel, set] = useState<number[]>([]), [q, setQ] = useState(1), [note, setNote] = useState(''), [err, setErr] = useState<number | null>(null)
  const price = p.price_cents + p.groups.flatMap(g => g.options).filter(o => sel.includes(o.id)).reduce((n, o) => n + o.price_cents, 0)
  return (
    <form onSubmit={e => { e.preventDefault(); const bad = p.groups.find(g => g.options.filter(o => sel.includes(o.id)).length < g.min); if (bad) { setErr(bad.id); document.getElementById('g-' + bad.id)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return } done(sel, q, note.trim()) }}>
      <h2 className="text-[30px]">{pick(p, 'name', lang)}</h2><p className="mt-2 text-ink-soft">{pick(p, 'desc', lang)}</p>{p.allergens.length > 0 && <p className="mt-1 text-[14px] text-ink-soft">{t('Allergènes : ', 'Allergens: ')}{allergenText(p, lang)}</p>}
      {p.groups.map(g => { const n = g.options.filter(o => sel.includes(o.id)).length; return (
        <fieldset key={g.id} id={'g-' + g.id} className="mt-6"><legend className="font-semibold">{pick(g, 'name', lang)} <span className={`text-[15px] font-normal ${err === g.id ? 'text-neon' : 'text-ink-soft'}`}>{g.min > 0 ? g.max === 1 ? t('1 choix obligatoire', '1 choice required') : t(`${g.min} à ${g.max} choix`, `${g.min} to ${g.max} choices`) : t(`${g.max} maximum`, `up to ${g.max}`)}</span></legend>
          <div className="mt-2 divide-y divide-ink/10 rounded-xl border border-ink/20 bg-white">{g.options.map(o => { const on = sel.includes(o.id), dis = !o.available || offOptions.includes(o.id) || (!on && g.max > 1 && n >= g.max); return (
            <label key={o.id} className={`flex min-h-[52px] items-center gap-3 px-4 ${dis ? 'opacity-45' : ''}`}><input type={g.max === 1 && g.min === 1 ? 'radio' : 'checkbox'} name={'g' + g.id} checked={on} disabled={dis} onChange={() => { setErr(null); set(s => on ? s.filter(x => x !== o.id) : [...(g.max === 1 ? s.filter(x => !g.options.some(y => y.id === x)) : s), o.id]) }} className="size-5 accent-neon" /><span className="grow">{pick(o, 'name', lang)}</span>{o.price_cents > 0 && <span className="num text-ink-soft">+ {euro(o.price_cents, lang)}</span>}</label>) })}</div></fieldset>) })}
      <label className="mt-6 block font-semibold" htmlFor="note">{t('Une précision ?', 'Any request?')}</label><input id="note" value={note} onChange={e => setNote(e.target.value)} maxLength={140} placeholder={t('Sans oignon, sauce à part', 'No onion, sauce on the side')} className="field mt-2" />
      <div className="mt-7 flex items-center gap-4"><Qty n={q} set={setQ} min={1} label={t('Quantité', 'Quantity')} /><button className="btn btn-red grow justify-between"><span>{t('Ajouter', 'Add')}</span><span className="num">{euro(price * q, lang)}</span></button></div>
    </form>
  )
}
type CO = { lang: Lang; cart: Line[]; byId: Map<number, Product>; unit: (l: Line) => number; total: number; setQty: (k: string, n: number) => void; off: (p: Product) => boolean; live: ReturnType<typeof useLive>; min: number; onsite: boolean; online: boolean; add: (p: Product) => void; extras: Product[]; clear: () => void; phone: string }
function Checkout({ lang, cart, byId, unit, total, setQty, off, live, min, onsite, online, add, extras, clear }: CO) {
  const t = tr(lang), [step, setStep] = useState(0), [slot, setSlot] = useState<string | null | undefined>(undefined), [day, setDay] = useState(''), [promo, setPromo] = useState(''), [deal, setDeal] = useState<{ code: string; discount: number; for: number } | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const key = useRef<{ k: string; sig: string } | null>(null)
  const slots = live?.slots ?? [], days = [...new Set(slots.map(s => s.day))], cur = days.includes(day) ? day : days[0], gone = cart.filter(l => off(byId.get(l.product_id)!))
  const discount = deal && deal.for === total ? deal.discount : 0, today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), label = (d: string) => d === today ? t('Aujourd’hui', 'Today') : new Date(d + 'T12:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
  const lines = cart.map(({ key: _k, ...l }) => l) // eslint-disable-line
  if (!cart.length) return <><h2 className="text-[28px]">{t('Mon panier', 'My basket')}</h2><p className="mt-3 text-ink-soft">{t('Il est vide pour l’instant. Ajoutez un plat pour commencer.', 'It’s empty for now. Add a dish to start.')}</p></>
  const bill = <div className="num mt-4 space-y-1 border-t border-ink/15 pt-4">{discount > 0 && <p className="flex justify-between"><span>{t('Remise ', 'Discount ')}{deal!.code}</span><span>− {euro(discount, lang)}</span></p>}<p className="flex justify-between text-[20px] font-semibold"><span>Total</span><span>{euro(total - discount, lang)}</span></p></div>
  if (step === 0) return (
    <>
      <h2 className="text-[28px]">{t('Mon panier', 'My basket')}</h2>
      <ul className="mt-3 divide-y divide-ink/12">{cart.map(l => { const p = byId.get(l.product_id)!; return <li key={l.key} className="py-4"><div className="flex justify-between gap-3"><p className="font-semibold">{pick(p, 'name', lang)}{off(p) && <span className="block text-[15px] font-medium text-neon">{t('Épuisé : retirez-le pour continuer', 'Sold out: remove it to continue')}</span>}</p><span className="num font-semibold">{euro(unit(l) * l.qty, lang)}</span></div>
        {(l.option_ids.length > 0 || l.note) && <p className="mt-0.5 text-[15px] text-ink-soft">{[...p.groups.flatMap(g => g.options).filter(o => l.option_ids.includes(o.id)).map(o => pick(o, 'name', lang)), l.note].filter(Boolean).join(', ')}</p>}
        <div className="mt-2"><Qty n={l.qty} set={n => setQty(l.key, n)} label={pick(p, 'name', lang)} /></div></li> })}</ul>
      {extras.length > 0 && <div className="mt-2 rounded-2xl bg-plaster p-4"><p className="font-semibold">{t('Et avec ça ?', 'Anything else?')}</p>{extras.map(p => <div key={p.id} className="mt-2 flex items-center justify-between gap-3"><span>{pick(p, 'name', lang)} <span className="num text-ink-soft">{euro(p.price_cents, lang)}</span></span><button onClick={() => add(p)} aria-label={t('Ajouter ', 'Add ') + pick(p, 'name', lang)} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white"><Icon d={I.plus} size={18} /></button></div>)}</div>}
      <form className="mt-5 flex gap-2" onSubmit={async e => { e.preventDefault(); setErr(''); if (!promo.trim()) return; try { const r = await api('/api/orders', { lines, promo, locale: lang }, 'PUT'); setDeal({ code: promo.trim().toUpperCase(), discount: r.discount, for: total }) } catch (x) { setDeal(null); setErr((x as Error).message) } }}><label className="sr-only" htmlFor="promo">{t('Code promo', 'Promo code')}</label><input id="promo" value={promo} onChange={e => setPromo(e.target.value)} placeholder={t('Code promo', 'Promo code')} className="field !py-2.5" /><button className="btn btn-line !px-5">{t('Appliquer', 'Apply')}</button></form>
      {err && <p role="alert" className="mt-2 text-neon">{err}</p>}{bill}
      {total < min && <p className="mt-3 text-[15px]">{t(`Encore ${euro(min - total, lang)} pour atteindre le minimum de ${euro(min, lang)}.`, `${euro(min - total, lang)} more to reach the ${euro(min, lang)} minimum.`)}</p>}
      <button disabled={total < min || gone.length > 0 || !live?.open} onClick={() => { setErr(''); setStep(1) }} className="btn btn-red mt-5 w-full">{t('Choisir l’heure de retrait', 'Choose pick-up time')}</button>
    </>
  )
  if (step === 1) return (
    <>
      <Back go={() => setStep(0)} l={t('Panier', 'Basket')} /><h2 className="mt-2 text-[28px]">{t('Quand passez-vous ?', 'When will you come?')}</h2>
      {!slots.length ? <p className="mt-4">{t('Aucun créneau de retrait n’est ouvert dans les prochains jours.', 'No pick-up slot is open in the coming days.')}</p> : <>
        {days[0] === today && <button onClick={() => { setSlot(null); setStep(2) }} className="mt-5 flex min-h-[64px] w-full items-center justify-between rounded-2xl bg-ink px-5 text-left text-white"><span className="font-semibold">{t('Dès que possible', 'As soon as possible')}</span><span className="num">{t('vers ', 'around ')}{slots[0].time}</span></button>}
        <div className="mt-5 flex flex-wrap gap-2">{days.map(d => <button key={d} aria-pressed={d === cur} onClick={() => setDay(d)} className="min-h-11 rounded-full border border-ink/30 px-4 font-medium aria-pressed:bg-ink aria-pressed:text-white">{label(d)}</button>)}</div>
        <div className="num mt-4 grid grid-cols-4 gap-2">{slots.filter(s => s.day === cur).map(s => <button key={s.at} onClick={() => { setSlot(s.at); setStep(2) }} className="min-h-12 rounded-xl border border-ink/25 bg-white font-semibold transition-colors hover:border-ink hover:bg-ink hover:text-white">{s.time}</button>)}</div></>}
    </>
  )
  const at = slot === null ? t(`dès que possible, vers ${slots[0]?.time ?? ''}`, `as soon as possible, around ${slots[0]?.time ?? ''}`) : (() => { const s = slots.find(x => x.at === slot); return s ? `${label(s.day)} ${t('à', 'at')} ${s.time}` : '' })()
  return (
    <form onSubmit={async e => {
      e.preventDefault(); const f = new FormData(e.currentTarget); setErr(''); setBusy(true)
      const body = { lines, slot: slot ?? null, name: f.get('name'), phone: f.get('phone'), email: f.get('email'), allergies: f.get('allergies'), notes: f.get('notes'), payment: f.get('pay'), marketing: f.get('mk') === 'on', locale: lang, ...(discount ? { promo: deal!.code } : {}) }
      // La même clé est renvoyée tant que la commande n'a pas changé : une coupure réseau ne crée jamais de doublon.
      const sig = JSON.stringify(body); if (key.current?.sig !== sig) key.current = { k: newKey(), sig }
      try {
        const r = await api<{ token: string; pay?: string }>('/api/orders', { ...body, idempotency_key: key.current.k })
        const o = await api<{ number: number }>('/api/orders/' + r.token).catch(() => ({ number: 0 }))
        save('damoui-orders', [{ token: r.token, number: o.number, at: new Date().toISOString() }, ...load<object[]>('damoui-orders', [])].slice(0, 10)); clear(); save('damoui-cart', [])
        location.href = r.pay ?? href(lang, '/commande/' + r.token)
      } catch (x) { setErr((x as Error).message); setBusy(false); if ((x as ApiError).code === 'slot_taken') setStep(1); if ((x as ApiError).code === 'unavailable') setStep(0) }
    }}>
      <Back go={() => setStep(1)} l={t('Heure de retrait', 'Pick-up time')} /><h2 className="mt-2 text-[28px]">{t('Vos coordonnées', 'Your details')}</h2><p className="mt-1 text-ink-soft">{t('Retrait ', 'Pick-up ')}{at}</p>
      <div className="mt-5 space-y-4"><F l={t('Nom', 'Name')} n="name" a="name" /><F l={t('Téléphone', 'Phone')} n="phone" a="tel" ty="tel" /><F l="E-mail" n="email" a="email" ty="email" /><F l={t('Allergies (facultatif)', 'Allergies (optional)')} n="allergies" opt /><F l={t('Message (facultatif)', 'Message (optional)')} n="notes" opt />
        <fieldset><legend className="font-medium">{t('Paiement', 'Payment')}</legend><div className="mt-2 divide-y divide-ink/10 rounded-xl border border-ink/20 bg-white">{online && <label className="flex min-h-[52px] items-center gap-3 px-4"><input type="radio" name="pay" value="online" defaultChecked required className="size-5 accent-neon" />{t('En ligne par carte (Stripe)', 'Online by card (Stripe)')}</label>}{onsite && <label className="flex min-h-[52px] items-center gap-3 px-4"><input type="radio" name="pay" value="onsite" defaultChecked={!online} required className="size-5 accent-neon" />{t('Sur place, au retrait', 'On site, at pick-up')}</label>}</div></fieldset>
        <label className="flex gap-3 text-[15px]"><input type="checkbox" name="mk" className="mt-0.5 size-5 shrink-0 accent-neon" />{t('Recevoir les offres du restaurant par e-mail (facultatif).', 'Receive the restaurant’s offers by e-mail (optional).')}</label></div>
      {err && <p role="alert" className="mt-4 rounded-xl bg-neon/10 p-3 text-neon">{err}</p>}{bill}
      <button disabled={busy || (!online && !onsite)} className="btn btn-red mt-5 w-full">{busy ? t('Envoi…', 'Sending…') : t('Commander avec obligation de paiement', 'Order with obligation to pay')}</button>
      <p className="mt-3 text-[14px] text-ink-soft">{t('En commandant, vous acceptez les ', 'By ordering you accept the ')}<Link className="link" href={href(lang, '/cgv')} target="_blank">{t('conditions de vente', 'terms of sale')}</Link>. {t('Vos données servent à préparer la commande : ', 'Your data is used to prepare the order: ')}<Link className="link" href={href(lang, '/confidentialite')} target="_blank">{t('confidentialité', 'privacy')}</Link>.</p>
    </form>
  )
}
const Back = ({ go, l }: { go: () => void; l: string }) => <button type="button" onClick={go} className="-ml-1 inline-flex min-h-11 items-center gap-2 font-medium"><Icon d={I.back} size={18} />{l}</button>
export function F({ l, n, a, ty = 'text', opt, ...r }: { l: string; n: string; a?: string; ty?: string; opt?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) { return <label className="block font-medium">{l}<input {...r} name={n} type={ty} autoComplete={a} required={!opt} className="field mt-1.5 font-normal" /></label> }
