import 'server-only'
import { sql, AppError } from './db'
import { getMenu } from './menu'
import { getSettings } from './settings'
import { addDays, at, today } from './time'
import type { Me } from './auth'
import type { Area, Order, Resa, Role, Table } from './types'

export const listOrders = (where: ReturnType<typeof sql>) => sql<Order[]>`select id, number, status, name, phone, email, notes, allergies, slot_at, asap, total_cents, discount_cents, payment_method, payment_status, refunded_cents, created_at, received_at, accepted_at, preparing_at, ready_at, collected_at,
  coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty, 'unit_cents', i.unit_cents, 'options', i.options, 'note', i.note) order by i.id) from order_items i where i.order_id = orders.id), '[]') as items from orders ${where}`
export const listResas = (from: Date, to: Date) => sql<Resa[]>`select r.id, r.ref, r.starts_at, r.ends_at, r.party, r.name, r.phone, r.email, r.notes, r.allergies, r.high_chairs, r.area_pref, r.occasion, r.status, r.source, r.deposit_cents, r.deposit_status,
  coalesce((select array_agg(table_id::int order by table_id) from reservation_tables t where t.reservation_id = r.id), '{}') as tables,
  (select count(*)::int from reservations x where x.customer_id = r.customer_id and x.status = 'done') as visits, (select count(*)::int from reservations x where x.customer_id = r.customer_id and x.status = 'no_show') as no_shows
  from reservations r where r.starts_at >= ${from} and r.starts_at < ${to} order by r.starts_at, r.created_at`

/** État temps réel partagé par la cuisine et la salle. */
export async function liveState(view: string, day: string, rev: number | null) {
  const [{ n }] = await sql`select n from revision`
  const base = { rev: n as number, now: new Date().toISOString(), day }
  if (rev !== null && rev === n) return { ...base, unchanged: true }
  const s = await getSettings()
  const [orders, messages, products] = await Promise.all([
    listOrders(sql`where status in ('new','accepted','preparing','ready') or (status in ('collected','cancelled') and coalesce(collected_at, cancelled_at) > now() - interval '12 hours') order by slot_at, number`),
    sql`select id, from_role, text, staff_name, created_at from floor_messages where ack_at is null and created_at > now() - interval '4 hours' order by id`,
    sql`select p.id, p.name_fr, p.available, p.takeaway, c.name_fr as category from products p join categories c on c.id = p.category_id where not p.archived order by c.position, p.position`,
  ])
  const collect = { mode: s.collect.mode, paused: s.collect.paused, enabled: s.collect.enabled, modes: s.collect.modes }
  if (view === 'kitchen') {
    const [c] = await sql`select coalesce(sum(party), 0)::int as covers, count(*)::int as n from reservations where starts_at >= ${at(day, '00:00')} and starts_at < ${at(addDays(day, 1), '00:00')} and status in ('confirmed','arrived','seated')`
    return { ...base, orders, messages, products, collect, covers: c.covers }
  }
  const [resas, areas, tables, waitlist] = await Promise.all([
    listResas(at(day, '00:00'), at(addDays(day, 1), '06:00')),
    sql<Area[]>`select * from areas order by position, id`, sql<Table[]>`select * from dining_tables where active order by area_id, id`,
    sql`select * from waitlist where wanted_date = ${day} and status in ('waiting','contacted') order by created_at`,
  ])
  return { ...base, orders, messages, products, collect, resas, areas, tables, waitlist, services: s.hours.weekly, durations: s.reservations.durations }
}

const OPS: Role[] = ['admin', 'manager']
type Q = { roles: Role[]; run: (p: URLSearchParams) => Promise<unknown> }
const range = (p: URLSearchParams) => { const d = Math.min(400, Math.max(7, Number(p.get('days')) || 30)); return { d, from: at(addDays(today(), -d + 1), '00:00'), prev: at(addDays(today(), -2 * d + 1), '00:00'), to: at(addDays(today(), 1), '00:00') } }

export async function stats(p: URLSearchParams) {
  const { d, from, prev, to } = range(p), s = await getSettings()
  const kpi = async (a: Date, b: Date) => {
    const [[o], [r]] = await Promise.all([
      sql`select count(*) filter (where status <> 'cancelled')::int as orders, coalesce(sum(total_cents - refunded_cents) filter (where status <> 'cancelled'), 0)::int as revenue, count(*) filter (where status = 'cancelled')::int as cancelled,
        round(avg(extract(epoch from ready_at - preparing_at) / 60) filter (where ready_at is not null and preparing_at is not null))::int as prep from orders where slot_at >= ${a} and slot_at < ${b} and status <> 'pending_payment'`,
      sql`select count(*)::int as total, count(*) filter (where status in ('confirmed','arrived','seated','done'))::int as kept, coalesce(sum(party) filter (where status in ('confirmed','arrived','seated','done')), 0)::int as covers, count(*) filter (where status = 'cancelled')::int as cancelled, count(*) filter (where status = 'no_show')::int as no_show from reservations where starts_at >= ${a} and starts_at < ${b} and status <> 'awaiting_deposit'`,
    ])
    return { ...o, reservations: r.kept, covers: r.covers, resa_total: r.total, resa_cancelled: r.cancelled, no_show: r.no_show } as Record<string, number>
  }
  const [cur, before, daily, top, hours, external, demo] = await Promise.all([
    kpi(from, to), kpi(prev, from),
    sql`select g::date::text as day, coalesce(o.rev, 0)::int as revenue, coalesce(o.n, 0)::int as orders, coalesce(r.c, 0)::int as covers from generate_series(${addDays(today(), -d + 1)}::date, ${today()}::date, '1 day') g
      left join (select (slot_at at time zone 'Europe/Paris')::date dd, sum(total_cents - refunded_cents) rev, count(*) n from orders where status not in ('cancelled','pending_payment') and slot_at >= ${from} group by 1) o on o.dd = g
      left join (select (starts_at at time zone 'Europe/Paris')::date dd, sum(party) c from reservations where status in ('confirmed','arrived','seated','done') and starts_at >= ${from} group by 1) r on r.dd = g order by 1`,
    sql`select i.name, sum(i.qty)::int as qty, sum(i.qty * i.unit_cents)::int as revenue from order_items i join orders o on o.id = i.order_id where o.status not in ('cancelled','pending_payment') and o.slot_at >= ${from} and o.slot_at < ${to} group by 1 order by 2 desc limit 8`,
    sql`select extract(hour from t at time zone 'Europe/Paris')::int as hour, sum(n)::int as n from (select slot_at t, 1 n from orders where status not in ('cancelled','pending_payment') and slot_at >= ${from} and slot_at < ${to} union all select starts_at, party from reservations where status in ('confirmed','arrived','seated','done') and starts_at >= ${from} and starts_at < ${to}) x group by 1 order by 1`,
    sql`select coalesce(sum(total_cents), 0)::int as total, count(*)::int as days, max(imported_at) as at from external_sales where day >= ${addDays(today(), -d + 1)}`,
    sql`select (select count(*) from orders where demo and slot_at >= ${from})::int + (select count(*) from reservations where demo and starts_at >= ${from})::int as n`,
  ])
  let services = 0; for (let i = 0; i < d; i++) { const dd = addDays(today(), -i); services += (s.hours.weekly[String(new Date(dd + 'T12:00Z').getUTCDay())] ?? []).length }
  return { days: d, cur, before, daily, top, hours, external: external[0], demo: demo[0].n, capacity: services * s.reservations.maxCoversPerService }
}

export const queries: Record<string, Q> = {
  dashboard: { roles: OPS, run: async () => {
    const t = today(), a = at(t, '00:00'), b = at(addDays(t, 1), '00:00')
    const [orders, resas, requests, off, s, outbox, demo] = await Promise.all([
      listOrders(sql`where slot_at >= ${a} and slot_at < ${b} and status <> 'pending_payment' order by slot_at`), listResas(a, b), sql`select count(*)::int n from requests where status = 'new'`,
      sql`select id, name_fr from products where not available and not archived order by name_fr`, getSettings(), sql`select count(*)::int n from outbox where status = 'failed' and created_at > now() - interval '2 days'`,
      sql`select count(*)::int n from products where demo and not archived`,
    ])
    return { orders, resas, requests: requests[0].n, off, collect: s.collect, hours: s.hours, failed: outbox[0].n, demoProducts: demo[0].n, demo: s.demo.enabled, services: { stripe: !!process.env.STRIPE_SECRET_KEY && !!process.env.STRIPE_WEBHOOK_SECRET, resend: !!process.env.RESEND_API_KEY, sms: !!process.env.TWILIO_ACCOUNT_SID } }
  } },
  menu: { roles: [...OPS, 'kitchen'], run: () => getMenu({ all: true }) },
  media: { roles: OPS, run: () => sql`select id, name, alt, rights, length(bytes) as size, created_at from media order by created_at desc` },
  resas: { roles: ['admin', 'manager', 'server'], run: async p => {
    const from = p.get('from') || today(), n = Math.min(31, Number(p.get('days')) || 7), to = addDays(from, n)
    const [resas, tables, s, waitlist, closures] = await Promise.all([listResas(at(from, '00:00'), at(to, '00:00')), sql`select id, number from dining_tables`, getSettings(), sql`select *, wanted_date::text from waitlist where status in ('waiting','contacted') and wanted_date >= ${today()} order by waitlist.wanted_date`, sql`select *, date_from::text, date_to::text from closures where date_to >= ${from} order by closures.date_from`])
    return { resas, tables, weekly: s.hours.weekly, max: s.reservations.maxCoversPerService, waitlist, closures }
  } },
  floor: { roles: OPS, run: async () => ({ areas: await sql`select * from areas order by position, id`, tables: await sql`select * from dining_tables where active order by id` }) },
  orders: { roles: OPS, run: async p => { const q = (p.get('q') || '').trim(), n = /^\d{1,8}$/.test(q) ? Number(q) : 0; return listOrders(sql`where status <> 'pending_payment' ${q ? sql`and (number = ${n} or name ilike ${'%' + q + '%'} or email ilike ${'%' + q + '%'} or phone ilike ${'%' + q + '%'})` : sql``} order by slot_at desc limit 80`) } },
  settings: { roles: OPS, run: async () => ({ settings: await getSettings(), closures: await sql`select *, date_from::text, date_to::text from closures where date_to >= current_date - 1 order by closures.date_from`, services: { stripe: !!process.env.STRIPE_SECRET_KEY, webhook: !!process.env.STRIPE_WEBHOOK_SECRET, resend: !!process.env.RESEND_API_KEY, sms: !!process.env.TWILIO_ACCOUNT_SID } }) },
  commercial: { roles: OPS, run: async () => { const [promos, offers, gifts, requests, news] = await Promise.all([sql`select *, starts_on::text, ends_on::text from promos order by id desc`, sql`select *, starts_on::text, ends_on::text from offers order by id desc`, sql`select *, expires_on::text from gift_cards order by id desc limit 200`, sql`select *, wanted_date::text from requests order by status desc, id desc limit 200`, sql`select count(*)::int n from newsletter`]); return { promos, offers, gifts, requests, newsletter: news[0].n } } },
  customers: { roles: OPS, run: async p => { const q = '%' + (p.get('q') || '') + '%'; return sql`select c.*, c.birthday::text, (select count(*)::int from reservations r where r.customer_id = c.id and r.status = 'done') as visits, (select count(*)::int from reservations r where r.customer_id = c.id and r.status = 'no_show') as no_shows, (select count(*)::int from orders o where o.customer_id = c.id and o.status = 'collected') as orders from customers c where name ilike ${q} or phone ilike ${q} or email ilike ${q} order by created_at desc limit 100` } },
  staff: { roles: ['admin'], run: () => sql`select id, name, email, role, active from staff order by active desc, name` },
  journal: { roles: ['admin'], run: async () => ({ audit: await sql`select id, at, staff_name, action, detail from audit_log order by id desc limit 200`, outbox: await sql`select id, created_at, channel, recipient, subject, body, kind, status, error from outbox order by id desc limit 100` }) },
  content: { roles: OPS, run: async () => ({ settings: await getSettings(), reviews: await sql`select *, reviewed_on::text from reviews order by position, id`, media: await sql`select id, name, alt, rights from media order by created_at desc` }) },
  stats: { roles: OPS, run: stats },
}
export async function runQuery(name: string, p: URLSearchParams, u: Me) {
  const q = Object.hasOwn(queries, name) ? queries[name] : null
  if (!q) throw new AppError('Vue inconnue.', 404)
  if (!q.roles.includes(u.role)) throw new AppError('Votre compte n’a pas accès à cette vue.', 403, 'forbidden')
  return q.run(p)
}
