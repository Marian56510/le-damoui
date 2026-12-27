import 'server-only'
import { randomBytes } from 'node:crypto'
import { sql, tx, AppError, type Db } from './db'
import { getSettings } from './settings'
import { addDays, addMin, at, dayOf, hhmm, mins, timeOf, today, weekday } from './time'
import type { Service, Settings, Table } from './types'

export const token = () => randomBytes(24).toString('base64url')
export const makeRef = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = randomBytes(6); return Array.from(b, x => a[x % a.length]).join('') }
export const duration = (s: Settings, party: number) => party <= 2 ? s.reservations.durations.small : party <= 4 ? s.reservations.durations.medium : s.reservations.durations.large

type Closure = { date_from: string; date_to: string; time_from: string | null; time_to: string | null; scope: string; reason: string }
export async function closuresOn(db: Db, day: string, scope: 'reservations' | 'collect') {
  return db<Closure[]>`select date_from::text, date_to::text, time_from::text, time_to::text, scope, reason from closures where ${day}::date between date_from and date_to and scope in ('all', ${scope})`
}
export const isClosed = (cl: readonly Closure[], m: number) => cl.some(c => (!c.time_from && !c.time_to) || (m >= (c.time_from ? mins(c.time_from) : 0) && m <= (c.time_to ? mins(c.time_to) : 1440)))
export const servicesOn = (s: Settings, day: string): Service[] => s.hours.weekly[String(weekday(day))] ?? []
export const serviceAt = (s: Settings, day: string, time: string) => servicesOn(s, day).find(x => mins(time) >= mins(x.open) && mins(time) <= mins(x.close))

type Busy = { table_id: number; from: number; to: number }
type Unit = { ids: number[]; seats: number; area: number; kind: string; x: number; y: number }
type DayState = { tables: (Table & { kind: string })[]; busy: Busy[]; covers: { start: number; party: number }[] }

async function dayState(db: Db, day: string, exclude?: string): Promise<DayState> {
  const from = at(day, '00:00'), to = at(addDays(day, 1), '06:00')
  // Une requête après l'autre : dans une transaction, le pooler de Supabase ne supporte pas les envois simultanés.
  const tables = await db`select t.*, a.kind from dining_tables t join areas a on a.id = t.area_id where t.active and a.open order by t.seats, t.id`
  const busy = await db`select table_id, lower(period) as f, upper(period) as t from reservation_tables where period && tstzrange(${from}, ${to}) ${exclude ? db`and reservation_id <> ${exclude}` : db``}`
  const covers = await db`select starts_at, party from reservations where starts_at >= ${from} and starts_at < ${to} and status not in ('cancelled','no_show') and (status <> 'awaiting_deposit' or created_at > now() - interval '35 minutes') ${exclude ? db`and id <> ${exclude}` : db``}`
  return {
    tables: tables as unknown as DayState['tables'],
    busy: busy.map(b => ({ table_id: b.table_id, from: +b.f, to: +b.t })),
    covers: covers.map(c => ({ start: +c.starts_at, party: c.party })),
  }
}
/** Tables fusionnées = une seule unité ; les autres sont indépendantes. */
function units(tables: DayState['tables']): Unit[] {
  const m = new Map<string, Unit>()
  for (const t of tables) {
    const k = t.merge_id ? 'm' + t.merge_id : 't' + t.id, u = m.get(k)
    if (u) { u.ids.push(t.id); u.seats += t.seats } else m.set(k, { ids: [t.id], seats: t.seats, area: t.area_id, kind: t.kind, x: t.x + t.w / 2, y: t.y + t.h / 2 })
  }
  return [...m.values()]
}
/** Plus petite table qui convient, sinon le plus petit assemblage de 2 à 4 tables voisines. */
export function pickTables(st: Pick<DayState, 'tables' | 'busy'>, start: Date, end: Date, party: number, area?: string | null): number[] | null {
  const s = +start, e = +end
  const free = units(st.tables).filter(u => (!area || u.kind === area) && u.ids.every(id => !st.busy.some(b => b.table_id === id && b.from < e && b.to > s)))
  const one = free.filter(u => u.seats >= party).sort((a, b) => a.seats - b.seats)[0]
  if (one) return one.ids
  let best: { ids: number[]; score: number } | null = null
  for (const seed of free) {
    const near = free.filter(u => u !== seed && u.area === seed.area).sort((a, b) => Math.hypot(a.x - seed.x, a.y - seed.y) - Math.hypot(b.x - seed.x, b.y - seed.y))
    let seats = seed.seats, dist = 0; const ids = [...seed.ids]
    for (const n of near.slice(0, 3)) {
      seats += n.seats; dist += Math.hypot(n.x - seed.x, n.y - seed.y); ids.push(...n.ids)
      if (seats >= party) { const score = (seats - party) * 100 + dist; if (!best || score < best.score) best = { ids, score }; break }
    }
  }
  return best?.ids ?? null
}

export type Slot = { time: string; service: string; indoor: boolean; terrace: boolean }
export async function availability(day: string, party: number, opts: { staff?: boolean; exclude?: string } = {}, db: Db = sql, given?: Settings): Promise<{ slots: Slot[]; closed: string | null; hasTerrace: boolean }> {
  const s = given ?? await getSettings(db), r = s.reservations
  const last = addDays(today(), r.daysAhead)
  if (!opts.staff && (!r.enabled || day < today() || day > last || party > r.maxOnlineParty)) return { slots: [], closed: !r.enabled ? 'disabled' : party > r.maxOnlineParty ? 'party' : 'range', hasTerrace: false }
  const services = servicesOn(s, day)
  if (!services.length) return { slots: [], closed: 'weekly', hasTerrace: false }
  const cl = await closuresOn(db, day, 'reservations'), st = await dayState(db, day, opts.exclude)
  const slots: Slot[] = [], min = Date.now() + (opts.staff ? -30 : r.minNoticeMinutes) * 6e4
  for (const sv of services) {
    const a = +at(day, sv.open), b = +at(day, sv.close)
    const total = st.covers.filter(c => c.start >= a && c.start <= b).reduce((n, c) => n + c.party, 0)
    for (let m = mins(sv.open); m <= mins(sv.last); m += r.slotMinutes) {
      const start = at(day, hhmm(m)), end = addMin(start, duration(s, party))
      if (+start < min || isClosed(cl, m) || total + party > r.maxCoversPerService) continue
      if (st.covers.filter(c => Math.abs(c.start - +start) < r.slotMinutes * 6e4).reduce((n, c) => n + c.party, 0) + party > r.maxCoversPerSlot) continue
      const indoor = !!pickTables(st, start, end, party, 'indoor'), terrace = !!pickTables(st, start, end, party, 'terrace')
      if (indoor || terrace) slots.push({ time: hhmm(m), service: sv.name, indoor, terrace })
    }
  }
  return { slots, closed: cl.some(c => !c.time_from && !c.time_to) ? 'exceptional' : null, hasTerrace: st.tables.some(t => t.kind === 'terrace') }
}

export async function upsertCustomer(db: Db, c: { name: string; phone?: string; email?: string; marketing?: boolean }): Promise<number | null> {
  const email = c.email?.trim().toLowerCase() || null, phone = c.phone?.trim() || ''
  if (!email && !phone) return null
  if (!email) {
    const [f] = await db`select id from customers where phone = ${phone} and email is null limit 1`
    if (f) return f.id
  }
  const [r] = await db`insert into customers (name, phone, email, marketing_consent, consent_at) values (${c.name}, ${phone}, ${email}, ${!!c.marketing}, ${c.marketing ? new Date() : null})
    on conflict (email) do update set phone = case when excluded.phone <> '' then excluded.phone else customers.phone end,
      marketing_consent = customers.marketing_consent or excluded.marketing_consent, consent_at = coalesce(customers.consent_at, excluded.consent_at) returning id`
  return r.id
}

export type BookInput = { date: string; time: string; party: number; name: string; phone?: string; email?: string; notes?: string; allergies?: string; high_chairs?: number; area?: 'indoor' | 'terrace' | null; occasion?: string; source: 'web' | 'phone' | 'walkin'; locale?: string; marketing?: boolean; idempotency_key?: string; force?: boolean; table_ids?: number[]; duration?: number }
export async function lockDay(db: Db, day: string) { await db`select pg_advisory_xact_lock(hashtext(${'resa:' + day}))` }

export async function book(input: BookInput) {
  return tx(async db => {
    await lockDay(db, input.date)
    if (input.idempotency_key) { const [dup] = await db`select * from reservations where idempotency_key = ${input.idempotency_key}`; if (dup) return { resa: dup, tables: [], duplicate: true } }
    const s = await getSettings(db), staff = input.source !== 'web'
    // Les tables gardées par un acompte jamais payé sont rendues avant de chercher.
    await db`with x as (update reservations set status = 'cancelled', cancelled_at = now() where status = 'awaiting_deposit' and created_at < now() - interval '35 minutes' returning id) delete from reservation_tables using x where reservation_id = x.id`
    const start = at(input.date, input.time), end = addMin(start, input.duration ?? duration(s, input.party))
    let ids: number[] | null = null
    if (staff && input.table_ids?.length) ids = input.table_ids
    else {
      if (!input.force) {
        const av = await availability(input.date, input.party, { staff }, db, s)
        const slot = av.slots.find(x => x.time === input.time)
        if (input.source !== 'walkin' && (!slot || (input.area && !slot[input.area]))) throw new AppError('Ce créneau vient d’être pris. Choisissez une autre heure.', 409, 'slot_taken')
      }
      ids = pickTables(await dayState(db, input.date), start, end, input.party, input.area ?? null)
      if (!ids && !input.force) throw new AppError('Plus de table disponible pour ce créneau.', 409, 'slot_taken')
    }
    const deposit = input.source === 'web' && s.reservations.depositEnabled && !!process.env.STRIPE_SECRET_KEY && input.party >= s.reservations.depositFromParty ? s.reservations.depositCentsPerGuest * input.party : 0
    const customer = await upsertCustomer(db, input)
    const walkin = input.source === 'walkin'
    const [resa] = await db`insert into reservations ${db({
      ref: makeRef(), token: token(), starts_at: start, ends_at: end, party: input.party, name: input.name, phone: input.phone ?? '', email: input.email?.toLowerCase() ?? '', notes: input.notes ?? '', allergies: input.allergies ?? '',
      high_chairs: input.high_chairs ?? 0, area_pref: input.area ?? null, occasion: input.occasion ?? '', source: input.source, locale: input.locale ?? 'fr', customer_id: customer,
      status: deposit ? 'awaiting_deposit' : walkin ? 'seated' : 'confirmed', seated_at: walkin ? new Date() : null, deposit_cents: deposit, deposit_status: deposit ? 'pending' : 'none', idempotency_key: input.idempotency_key ?? null,
    })} returning *`
    if (ids) await assign(db, resa.id, ids, start, end)
    if (ids && walkin) await db`update dining_tables set state = 'seated', state_at = now() where id in ${db(ids)}`
    return { resa, tables: ids ?? [], duplicate: false }
  }).catch(rethrowOverlap)
}
export function rethrowOverlap(e: unknown): never {
  if ((e as { code?: string })?.code === '23P01') throw new AppError('Une autre réservation occupe déjà cette table à cette heure.', 409, 'overlap')
  throw e
}
export async function assign(db: Db, id: string, tables: number[], start: Date, end: Date) {
  await db`delete from reservation_tables where reservation_id = ${id}`
  for (const t of tables) await db`insert into reservation_tables (reservation_id, table_id, period) values (${id}, ${t}, tstzrange(${start}, ${end}))`
}
export async function release(db: Db, id: string) { await db`delete from reservation_tables where reservation_id = ${id}` }

export async function changeResa(id: string, input: { date: string; time: string; party: number; area?: 'indoor' | 'terrace' | null; notes?: string }, staff = false) {
  return tx(async db => {
    const [cur] = await db`select * from reservations where id = ${id} for update`
    if (!cur) throw new AppError('Réservation introuvable.', 404)
    if (!['confirmed', 'arrived'].includes(cur.status)) throw new AppError('Cette réservation ne peut plus être modifiée.', 409)
    for (const d of [...new Set([dayOf(cur.starts_at), input.date])].sort()) await lockDay(db, d)
    const s = await getSettings(db), start = at(input.date, input.time), end = addMin(start, duration(s, input.party))
    const av = await availability(input.date, input.party, { staff, exclude: id }, db, s), slot = av.slots.find(x => x.time === input.time)
    if (!slot || (input.area && !slot[input.area])) throw new AppError('Ce créneau n’est plus disponible.', 409, 'slot_taken')
    const ids = pickTables(await dayState(db, input.date, id), start, end, input.party, input.area ?? null)
    if (!ids) throw new AppError('Plus de table disponible pour ce créneau.', 409, 'slot_taken')
    const [resa] = await db`update reservations set starts_at = ${start}, ends_at = ${end}, party = ${input.party}, area_pref = ${input.area ?? null}, notes = ${input.notes ?? cur.notes}, reminder_sent_at = null where id = ${id} returning *`
    await assign(db, id, ids, start, end)
    return resa
  }).catch(rethrowOverlap)
}
export { timeOf }
