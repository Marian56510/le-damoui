'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { Lang } from '@/lib/types'
import { href, tr } from '@/lib/i18n'
import { api, ApiError, newKey } from '@/lib/client'
import { I, Icon } from './site-chrome'
import { F } from './shop'

type Slot = { time: string; service: string; indoor: boolean; terrace: boolean }
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const parisToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })

export function Calendar({ value, set, lang, closed, daysAhead }: { value: string; set: (d: string) => void; lang: Lang; closed: (d: string) => boolean; daysAhead: number }) {
  const t = tr(lang), today = parisToday(), [ym, setYm] = useState(() => (value || today).slice(0, 7)), [y, m] = ym.split('-').map(Number)
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate(), lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, loc = lang === 'en' ? 'en-GB' : 'fr-FR'
  const max = new Date(Date.parse(today + 'T12:00Z') + daysAhead * 864e5).toISOString().slice(0, 10), go = (k: number) => setYm(new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7))
  return (
    <div className="rounded-[20px] bg-white p-4 select-none">
      <div className="flex items-center justify-between"><button type="button" aria-label={t('Mois précédent', 'Previous month')} disabled={ym <= today.slice(0, 7)} onClick={() => go(-1)} className="grid size-11 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-25"><Icon d={I.back} /></button><p className="font-semibold first-letter:uppercase" aria-live="polite">{new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(loc, { month: 'long', year: 'numeric' })}</p><button type="button" aria-label={t('Mois suivant', 'Next month')} disabled={ym >= max.slice(0, 7)} onClick={() => go(1)} className="grid size-11 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-25"><Icon d={I.arrow} /></button></div>
      <div className="mt-2 grid grid-cols-7 text-center text-[14px] text-ink-soft" aria-hidden>{(lang === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'M', 'J', 'V', 'S', 'D']).map((d, i) => <span key={i} className="py-1">{d}</span>)}</div>
      <div className="num grid grid-cols-7">{Array.from({ length: lead }, (_, i) => <span key={'x' + i} />)}{Array.from({ length: n }, (_, i) => { const d = iso(y, m - 1, i + 1), off = d < today || d > max || closed(d); return <button type="button" key={d} disabled={off} aria-pressed={d === value} aria-label={new Date(d + 'T12:00Z').toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }) + (off ? t(', indisponible', ', unavailable') : '')} onClick={() => set(d)} className={`mx-auto grid size-11 place-items-center rounded-full font-medium transition-colors disabled:text-ink/30 ${d === value ? 'bg-neon text-white' : off ? '' : 'hover:bg-ink/10'} ${d === today && d !== value ? 'ring-1 ring-ink/40' : ''}`}>{i + 1}</button> })}</div>
    </div>
  )
}
export function Slots({ slots, value, set }: { slots: Slot[]; value: string; set: (t: string) => void }) {
  return <>{[...new Set(slots.map(s => s.service))].map(sv => <div key={sv} className="mt-4"><p className="text-[15px] font-medium text-ink-soft">{sv}</p><div className="num mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5">{slots.filter(s => s.service === sv).map(s => <button type="button" key={s.time} aria-pressed={value === s.time} onClick={() => set(s.time)} className="min-h-12 rounded-xl border border-ink/25 bg-white font-semibold transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{s.time}</button>)}</div></div>)}</>
}
export function useSlots(date: string, party: number, exclude?: string) {
  const [d, set] = useState<{ slots: Slot[]; closed: string | null; hasTerrace: boolean } | null>(null), [err, setErr] = useState(''), [n, bump] = useState(0)
  useEffect(() => { if (!date) return; let on = true; set(null); setErr(''); const f = () => api(`/api/availability?date=${date}&party=${party}${exclude ? '&exclude=' + exclude : ''}`).then(x => on && set(x)).catch(e => on && setErr(e.message)); f(); const i = setInterval(f, 30000); return () => { on = false; clearInterval(i) } }, [date, party, exclude, n])
  return { d, err, reload: () => bump(x => x + 1) }
}
export type BookProps = { lang: Lang; openDays: number[]; closures: { date_from: string; date_to: string }[]; daysAhead: number; max: number; phone: string; deposit: { from: number; cents: number } | null }
export function BookingForm(p: BookProps) {
  const { lang, openDays, closures, max } = p, t = tr(lang), [party, setParty] = useState(2), [date, setDate] = useState(''), [time, setTime] = useState(''), [area, setArea] = useState<'indoor' | 'terrace' | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [wait, setWait] = useState<'' | 'form' | 'ok'>(''), key = useRef<{ k: string; sig: string } | null>(null), next = useRef<HTMLDivElement>(null)
  const { d, err: loadErr, reload } = useSlots(date, party), slot = d?.slots.find(s => s.time === time), closed = (x: string) => !openDays.includes(new Date(x + 'T12:00Z').getUTCDay()) || closures.some(c => x >= c.date_from && x <= c.date_to)
  useEffect(() => { if (time && d && !slot) setTime(''); if (area && slot && !slot[area]) setArea(null) }, [d]) // eslint-disable-line
  const nice = date && new Date(date + 'T12:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-16">
      <div className="space-y-6">
        <fieldset><legend className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>{t('Combien serez-vous ?', 'How many guests?')}</legend><div className="num mt-3 grid grid-cols-4 gap-2">{Array.from({ length: max }, (_, i) => i + 1).map(n => <button type="button" key={n} aria-pressed={party === n} onClick={() => setParty(n)} className="min-h-12 rounded-xl border border-ink/25 bg-white text-[18px] font-semibold transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{n}</button>)}</div><p className="mt-3">{t(`Plus de ${max} ? `, `More than ${max}? `)}<Link className="link font-medium" href={href(lang, '/groupes')}>{t('Demande de groupe', 'Group request')}</Link></p></fieldset>
        <div><p className="mb-3 text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>{t('Quel jour ?', 'Which day?')}</p><Calendar value={date} set={x => { setDate(x); setTime(''); setWait(''); if (innerWidth < 1024) setTimeout(() => next.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80) }} lang={lang} closed={closed} daysAhead={p.daysAhead} /></div>
      </div>
      <div ref={next} className="scroll-mt-24">
        {!date ? <p className="text-[22px] text-ink-soft lg:pt-2" style={{ fontFamily: 'var(--font-display)' }}>{t('Choisissez un jour pour voir les heures libres.', 'Choose a day to see available times.')}</p> : <>
          <h2 className="text-[30px] first-letter:uppercase">{nice}</h2>
          {loadErr && <p role="alert" className="mt-3 text-neon">{loadErr}</p>}{!d && !loadErr && <p className="mt-4 text-ink-soft">{t('Recherche des tables libres…', 'Looking for free tables…')}</p>}
          {d && d.slots.length > 0 && <Slots slots={d.slots} value={time} set={x => { setTime(x); setErr('') }} />}
          {d && !d.slots.length && <div className="mt-4 rounded-[20px] bg-paper p-6">{wait === 'ok' ? <p role="status">{t('Vous êtes sur la liste. Nous vous appelons si une table se libère.', 'You’re on the list. We’ll call you if a table frees up.')}</p> : <><p>{t(`Plus de table pour ${party} ce jour-là.`, `No table left for ${party} that day.`)}</p>{wait === '' ? <button className="btn btn-ink mt-4" onClick={() => setWait('form')}>{t('Me mettre sur liste d’attente', 'Join the waiting list')}</button> : <form className="mt-4 space-y-4" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget); try { await api('/api/waitlist', { wanted_date: date, party, name: f.get('name'), phone: f.get('phone') }); setWait('ok') } catch (x) { setErr((x as Error).message) } }}><F l={t('Nom', 'Name')} n="name" a="name" /><F l={t('Téléphone', 'Phone')} n="phone" ty="tel" a="tel" />{err && <p role="alert" className="text-neon">{err}</p>}<button className="btn btn-red">{t('M’inscrire', 'Sign up')}</button></form>}</>}</div>}
          {slot && <form className="mt-8 space-y-5 border-t border-ink/20 pt-8" onSubmit={async e => {
            e.preventDefault(); const f = new FormData(e.currentTarget); setErr(''); setBusy(true)
            const body = { date, time, party, area, name: f.get('name'), phone: f.get('phone'), email: f.get('email'), notes: f.get('notes'), allergies: f.get('allergies'), high_chairs: Number(f.get('chairs')), occasion: f.get('occasion'), marketing: f.get('mk') === 'on', locale: lang, website: f.get('website') || undefined }
            const sig = JSON.stringify(body); if (key.current?.sig !== sig) key.current = { k: newKey(), sig }
            try { const r = await api<{ token: string; pay?: string }>('/api/reservations', { ...body, idempotency_key: key.current.k }); location.href = r.pay ?? href(lang, '/reservation/' + r.token) } catch (x) { setErr((x as Error).message); setBusy(false); if ((x as ApiError).code === 'slot_taken') reload() }
          }}>
            {d?.hasTerrace && <fieldset><legend className="font-medium">{t('Où préférez-vous vous asseoir ?', 'Where would you like to sit?')}</legend><div className="mt-2 flex flex-wrap gap-2">{([[null, t('Peu importe', 'No preference'), true], ['indoor', t('En salle', 'Indoors'), slot.indoor], ['terrace', t('En terrasse', 'On the terrace'), slot.terrace]] as const).map(([k, l, ok]) => <button type="button" key={l} disabled={!ok} aria-pressed={area === k} onClick={() => setArea(k)} className="min-h-11 rounded-full border border-ink/30 bg-white px-5 font-medium disabled:line-through disabled:opacity-45 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{l}</button>)}</div></fieldset>}
            <div className="grid gap-5 sm:grid-cols-2"><F l={t('Nom', 'Name')} n="name" a="name" /><F l={t('Téléphone', 'Phone')} n="phone" ty="tel" a="tel" /></div><F l="E-mail" n="email" ty="email" a="email" />
            <F l={t('Allergies ou régime (facultatif)', 'Allergies or diet (optional)')} n="allergies" opt maxLength={300} />
            <div className="grid gap-5 sm:grid-cols-2"><label className="block font-medium">{t('Chaises hautes', 'High chairs')}<select name="chairs" className="field mt-1.5 font-normal">{[0, 1, 2, 3].map(n => <option key={n} value={n}>{n === 0 ? t('Aucune', 'None') : n}</option>)}</select></label><label className="block font-medium">Occasion<select name="occasion" className="field mt-1.5 font-normal"><option value="">{t('Simple envie', 'Just because')}</option><option value="Anniversaire">{t('Anniversaire', 'Birthday')}</option><option value="Repas de famille">{t('Repas de famille', 'Family meal')}</option><option value="Professionnel">{t('Repas professionnel', 'Business meal')}</option></select></label></div>
            <label className="block font-medium">{t('Une demande particulière ? (facultatif)', 'Any special request? (optional)')}<textarea name="notes" rows={2} maxLength={500} className="field mt-1.5 font-normal" /></label>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
            <label className="flex gap-3 text-[15px]"><input type="checkbox" name="mk" className="mt-0.5 size-5 shrink-0 accent-neon" />{t('Recevoir les offres du restaurant par e-mail (facultatif).', 'Receive the restaurant’s offers by e-mail (optional).')}</label>
            {p.deposit && party >= p.deposit.from && <p className="rounded-xl bg-paper p-4">{t(`Un acompte de ${(p.deposit.cents * party / 100).toFixed(2).replace('.', ',')} € est demandé pour confirmer cette table.`, `A €${(p.deposit.cents * party / 100).toFixed(2)} deposit is required to confirm this table.`)}</p>}
            {err && <p role="alert" className="rounded-xl bg-neon/10 p-3 text-neon">{err}</p>}
            <button disabled={busy} className="btn btn-red w-full sm:w-auto">{busy ? t('Envoi…', 'Sending…') : t(`Réserver pour ${party} à ${time}`, `Book for ${party} at ${time}`)}</button>
            <p className="text-[14px] text-ink-soft">{t('Vos données servent à gérer votre réservation. ', 'Your data is used to manage your booking. ')}<Link className="link" href={href(lang, '/confidentialite')} target="_blank">{t('Confidentialité', 'Privacy')}</Link></p>
          </form>}
          {err && !slot && wait !== 'form' && <p role="alert" className="mt-4 rounded-xl bg-neon/10 p-3 text-neon">{err}</p>}
        </>}
      </div>
    </div>
  )
}
export function ManageBooking({ lang, token, resa, book }: { lang: Lang; token: string; book: BookProps; resa: { date: string; time: string; party: number; area: 'indoor' | 'terrace' | null; status: string; ref: string; name: string; nice: string; past: boolean } }) {
  const t = tr(lang), [edit, setEdit] = useState(false), [date, setDate] = useState(resa.date), [party, setParty] = useState(resa.party), [time, setTime] = useState(resa.time), [err, setErr] = useState(''), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), { d } = useSlots(edit ? date : '', party, token)
  const send = async (body: object) => { setBusy(true); setErr(''); try { await api('/api/reservations/' + token, body); location.reload() } catch (x) { setErr((x as Error).message); setBusy(false) } }
  const H: Record<string, string> = { confirmed: t('Votre table est réservée', 'Your table is booked'), arrived: t('Bienvenue', 'Welcome'), seated: t('Bon appétit', 'Enjoy your meal'), done: t('Merci de votre visite', 'Thank you for coming'), cancelled: t('Réservation annulée', 'Booking cancelled'), no_show: t('Nous vous avons manqué', 'We missed you'), awaiting_deposit: t('Acompte en attente', 'Deposit pending') }
  return (
    <div className="max-w-[760px]">
      <h1 className="text-[clamp(42px,7vw,92px)]">{H[resa.status]}</h1><p className="mt-6 text-[22px]">{resa.nice} {t('à', 'at')} <strong className="num">{resa.time}</strong>, {resa.party} {t(resa.party > 1 ? 'personnes' : 'personne', resa.party > 1 ? 'guests' : 'guest')}</p><p className="mt-2 text-ink-soft">{resa.name}, {t('référence', 'reference')} <span className="num font-semibold text-ink">{resa.ref}</span></p>
      {resa.status === 'confirmed' && !resa.past && !edit && <div className="mt-9 flex flex-wrap gap-3"><button className="btn btn-ink" onClick={() => setEdit(true)}>{t('Modifier', 'Change')}</button>{sure ? <button disabled={busy} className="btn btn-red" onClick={() => send({ action: 'cancel' })}>{t('Confirmer l’annulation', 'Confirm cancellation')}</button> : <button className="btn btn-line" onClick={() => setSure(true)}>{t('Annuler ma réservation', 'Cancel my booking')}</button>}</div>}
      {edit && <div className="mt-9 max-w-[460px]"><div className="num grid grid-cols-4 gap-2">{Array.from({ length: book.max }, (_, i) => i + 1).map(n => <button key={n} aria-pressed={party === n} onClick={() => setParty(n)} className="min-h-12 rounded-xl border border-ink/25 bg-white font-semibold aria-pressed:bg-ink aria-pressed:text-white">{n}</button>)}</div><div className="mt-4"><Calendar value={date} set={x => { setDate(x); setTime('') }} lang={lang} daysAhead={book.daysAhead} closed={x => !book.openDays.includes(new Date(x + 'T12:00Z').getUTCDay()) || book.closures.some(c => x >= c.date_from && x <= c.date_to)} /></div>{d && (d.slots.length ? <Slots slots={d.slots} value={time} set={setTime} /> : <p className="mt-4">{t('Complet ce jour-là.', 'Fully booked that day.')}</p>)}
        <div className="mt-6 flex gap-3"><button disabled={busy || !d?.slots.some(s => s.time === time)} className="btn btn-red" onClick={() => send({ action: 'change', date, time, party, area: null })}>{t('Enregistrer', 'Save')}</button><button className="btn btn-line" onClick={() => setEdit(false)}>{t('Garder ma réservation', 'Keep my booking')}</button></div></div>}
      {err && <p role="alert" className="mt-4 text-neon">{err}</p>}
      <p className="mt-10">{t('Un imprévu ? Appelez-nous au ', 'Something came up? Call us on ')}<a className="link" href={'tel:' + book.phone.replace(/\s/g, '')}>{book.phone}</a></p>
    </div>
  )
}
export function GroupForm({ lang }: { lang: Lang }) {
  const t = tr(lang), [st, set] = useState(''), [err, setErr] = useState('')
  if (st === 'ok') return <p role="status" className="rounded-[20px] bg-paper p-7 text-[19px]">{t('Demande envoyée. Le restaurant vous recontacte pour en parler.', 'Request sent. The restaurant will get back to you.')}</p>
  return <form className="space-y-5 rounded-[24px] bg-paper p-7" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget); set('busy'); setErr(''); try { await api('/api/requests', { kind: f.get('kind'), name: f.get('name'), email: f.get('email'), phone: f.get('phone'), wanted_date: f.get('date') || null, party: Number(f.get('party')) || null, message: f.get('message') }); set('ok') } catch (x) { setErr((x as Error).message); set('') } }}>
    <label className="block font-medium">{t('Votre projet', 'Your plans')}<select name="kind" className="field mt-1.5 font-normal"><option value="group">{t('Repas de groupe', 'Group meal')}</option><option value="private">{t('Privatisation', 'Private hire')}</option><option value="gift">{t('Carte cadeau', 'Gift card')}</option><option value="contact">{t('Autre question', 'Other question')}</option></select></label>
    <div className="grid gap-5 sm:grid-cols-2"><F l={t('Nom', 'Name')} n="name" a="name" /><F l="E-mail" n="email" ty="email" a="email" /><F l={t('Téléphone', 'Phone')} n="phone" ty="tel" a="tel" /><F l={t('Nombre de personnes', 'Number of guests')} n="party" ty="number" min={1} max={500} opt /></div><F l={t('Date souhaitée', 'Preferred date')} n="date" ty="date" opt />
    <label className="block font-medium">Message<textarea name="message" rows={4} maxLength={1500} className="field mt-1.5 font-normal" /></label>{err && <p role="alert" className="text-neon">{err}</p>}<button disabled={st === 'busy'} className="btn btn-red">{t('Envoyer la demande', 'Send request')}</button>
  </form>
}
