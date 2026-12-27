import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import postgres from 'postgres'
import Stripe from 'stripe'
import { DB } from './setup'
const U = 'http://localhost:3100', sql = postgres(DB, { max: 2 })
let ip = 0
const call = async (path: string, body?: unknown, o: { method?: string; cookie?: string; headers?: Record<string, string> } = {}) => {
  const r = await fetch(U + path, { method: o.method ?? (body === undefined ? 'GET' : 'POST'), headers: { 'content-type': 'application/json', 'x-real-ip': `10.0.0.${++ip}`, ...(o.cookie ? { cookie: o.cookie } : {}), ...o.headers }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' })
  const t = await r.text(); let d: any = t; try { d = JSON.parse(t) } catch {} // eslint-disable-line
  return { s: r.status, d, r }
}
const login = async (email: string, password: string) => { const x = await call('/api/staff/login', { email, password }); expect(x.s).toBe(200); return x.r.headers.get('set-cookie')!.split(';')[0] }
const C: Record<string, string> = {}, act = (who: string, name: string, input: unknown) => call('/api/staff/action', { name, input }, { cookie: C[who] })
const key = () => crypto.randomUUID() + '-test', who = { name: 'Client Test', phone: '0600000000', email: 'client@example.com' }
let day = '', time = '', product: any, plain: any // eslint-disable-line
const book = (x: object = {}) => call('/api/reservations', { date: day, time, party: 2, ...who, idempotency_key: key(), ...x })
const order = (x: object = {}) => call('/api/orders', { lines: [{ product_id: plain.id, qty: 2, option_ids: [] }], slot: null, ...who, payment: 'onsite', idempotency_key: key(), ...x })
const slots = async () => (await call('/api/live')).d.slots as { at: string; left: number }[]

beforeAll(async () => {
  C.admin = await login('admin@demo.damoui', 'test-admin-1'); C.manager = await login('responsable@demo.damoui', 'test-manager-1'); C.server = await login('salle@demo.damoui', 'test-server-1'); C.kitchen = await login('cuisine@demo.damoui', 'test-kitchen-1')
  await sql`delete from reservations where starts_at > now()`
  for (let i = 5; i < 25 && !day; i++) { const d = new Date(Date.now() + i * 864e5).toISOString().slice(0, 10), a = (await call(`/api/availability?date=${d}&party=2`)).d; const s = a.slots?.filter((x: any) => x.time >= '19:00' && x.ok !== false && !x.full); if (s?.length) { day = d; time = s[0].time } } // eslint-disable-line
  expect(day).not.toBe('')
  ;[product] = await sql`select p.* from products p where takeaway and available and exists (select 1 from option_groups g where g.product_id = p.id and g.min > 0) order by id limit 1`
  ;[plain] = await sql`select p.* from products p where takeaway and available and price_cents >= 700 and not exists (select 1 from option_groups g where g.product_id = p.id and g.min > 0) order by id limit 1`
  product.id = Number(product.id); plain.id = Number(plain.id)
})
afterAll(() => sql.end())

describe('Réservation', () => {
  it('ne double jamais une table, même avec 25 demandes simultanées', async () => {
    const r = await Promise.all(Array.from({ length: 25 }, () => book()))
    expect(r.every(x => [200, 409].includes(x.s))).toBe(true)
    const ok = r.filter(x => x.s === 200).length
    expect(ok).toBeGreaterThan(0); expect(ok).toBeLessThan(25)
    expect(await sql`select 1 from reservation_tables a join reservation_tables b on a.table_id = b.table_id and a.reservation_id < b.reservation_id and a.period && b.period`).toHaveLength(0)
    const [{ n }] = await sql`select sum(party)::int n from reservations where starts_at = (${day + ' ' + time}::timestamp at time zone 'Europe/Paris') and status = 'confirmed'`
    const [{ value }] = await sql`select value from settings where key = 'reservations'`
    expect(n).toBe(ok * 2); expect(n).toBeLessThanOrEqual(value.maxCoversPerSlot)
  })
  it('la base refuse elle-même un chevauchement', async () => {
    const [a] = await sql`select * from reservation_tables limit 1`, [b] = await sql`select id from reservations where id <> ${a.reservation_id} and status = 'confirmed' limit 1`
    await expect(sql`insert into reservation_tables values (${b.id}, ${a.table_id}, ${a.period})`).rejects.toThrow(/no_double_booking/)
  })
  it('un double envoi ne crée qu’une réservation', async () => {
    await sql`delete from reservations where starts_at > now()`
    const k = key(), r = await Promise.all([book({ idempotency_key: k }), book({ idempotency_key: k })])
    expect(r[0].d.token).toBe(r[1].d.token)
  })
  it('le client modifie puis annule, et la table se libère', async () => {
    const { d } = await book({ allergies: 'Arachides', high_chairs: 1 })
    expect((await call('/api/reservations/' + d.token, { action: 'change', date: day, time, party: 4, area: null })).s).toBe(200)
    expect((await call('/api/reservations/' + d.token, { action: 'cancel' })).s).toBe(200)
    const [x] = await sql`select status, party, (select count(*)::int from reservation_tables where reservation_id = r.id) n from reservations r where token = ${d.token}`
    expect(x).toMatchObject({ status: 'cancelled', party: 4, n: 0 })
  })
  it('refuse les jours fermés, les groupes en ligne et les saisies invalides', async () => {
    await act('manager', 'closure.save', { date_from: day, date_to: day, time_from: null, time_to: null, scope: 'all', reason: 'Test' })
    expect((await book()).s).toBe(409)
    const [c] = await sql`select id from closures where reason = 'Test'`; expect((await act('manager', 'closure.delete', { id: Number(c.id) })).s).toBe(200)
    expect((await book({ party: 20 })).s).toBe(400); expect((await book({ email: 'non' })).s).toBe(400)
  })
  it('le serveur place, déplace, installe et libère', async () => {
    const { d } = await book(), [r] = await sql`select id from reservations where token = ${d.token}`
    const busy = (await sql`select table_id from reservation_tables where reservation_id <> ${r.id}`).map(x => Number(x.table_id)), [t] = await sql`select id from dining_tables where seats >= 4 and not id = any(${busy}) limit 1`
    expect((await act('server', 'resa.assign', { id: r.id, table_ids: [Number(t.id)] })).s).toBe(200)
    const other = (await book()).d.token, [o] = await sql`select id from reservations where token = ${other}`
    expect((await act('server', 'resa.assign', { id: o.id, table_ids: [Number(t.id)] })).s).toBe(409)
    for (const [to, state] of [['arrived', null], ['seated', 'seated'], ['done', 'dirty']]) { expect((await act('server', 'resa.status', { id: r.id, to })).s).toBe(200); if (state) expect((await sql`select state from dining_tables where id = ${t.id}`)[0].state).toBe(state) }
    expect((await act('server', 'table.state', { id: Number(t.id), state: 'free' })).s).toBe(200)
  })
})

describe('Click & Collect', () => {
  it('le serveur recalcule le prix et exige les choix obligatoires', async () => {
    const r = await call('/api/orders', { lines: [{ product_id: plain.id, qty: 3, option_ids: [], unit_cents: 1 }] }, { method: 'PUT' })
    expect(r.d.total).toBe(plain.price_cents * 3)
    expect((await call('/api/orders', { lines: [{ product_id: product.id, qty: 1, option_ids: [] }] }, { method: 'PUT' })).s).toBe(400)
    const p = await call('/api/orders', { lines: [{ product_id: plain.id, qty: 5, option_ids: [] }], promo: 'demo10' }, { method: 'PUT' })
    expect(p.d.discount).toBe(Math.round(plain.price_cents * 5 * .1))
  })
  it('un double envoi simultané ne crée qu’une commande', async () => {
    const k = key(), s = (await slots())[0].at, r = await Promise.all([1, 2, 3].map(() => order({ idempotency_key: k, slot: s })))
    expect(new Set(r.map(x => x.d.token)).size).toBe(1); expect(r[0].s).toBe(200)
    expect((await sql`select count(*)::int n from orders where idempotency_key = ${k}`)[0].n).toBe(1)
  })
  it('respecte le nombre de commandes par créneau', async () => {
    const s = (await slots()).at(-1)!, r = await Promise.all(Array.from({ length: s.left + 5 }, () => order({ slot: s.at })))
    expect(r.filter(x => x.s === 200)).toHaveLength(s.left); expect(r.filter(x => x.s === 409)).toHaveLength(5)
  })
  it('un plat épuisé disparaît aussitôt de la vente et du site', async () => {
    expect((await act('kitchen', 'product.available', { id: Number(plain.id), available: false })).s).toBe(200)
    expect((await order({ slot: (await slots())[1].at })).s).toBe(409)
    await act('kitchen', 'product.available', { id: Number(plain.id), available: true })
    expect((await act('manager', 'product.price', { id: Number(plain.id), price_cents: 1234 })).s).toBe(200)
    await new Promise(r => setTimeout(r, 300)); await call('/carte'); await new Promise(r => setTimeout(r, 500))
    expect((await call('/carte')).d).toContain('12,34'); await act('manager', 'product.price', { id: Number(plain.id), price_cents: plain.price_cents })
  })
  it('l’arrêt d’urgence bloque les nouvelles commandes sans toucher aux acceptées', async () => {
    const s = (await slots())[2].at, { d } = await order({ slot: s }), [o] = await sql`select id from orders where token = ${d.token}`
    await act('kitchen', 'order.status', { id: o.id, to: 'accepted' })
    expect((await act('kitchen', 'collect.pause', { paused: true })).s).toBe(200); expect((await order({ slot: s })).s).toBe(409)
    expect((await call('/api/orders/' + d.token)).d.status).toBe('accepted')
    await act('kitchen', 'collect.pause', { paused: false }); expect((await order({ slot: s })).s).toBe(200)
  })
})

describe('Cuisine', () => {
  it('suit la commande jusqu’à la remise et prévient le client une seule fois', async () => {
    const { d } = await order({ slot: (await slots())[3].at, allergies: 'Lait' }), k = (await call('/api/staff/state?view=kitchen', undefined, { cookie: C.kitchen })).d, o = k.orders.find((x: any) => x.allergies === 'Lait') // eslint-disable-line
    expect(o.status).toBe('new')
    for (const to of ['accepted', 'preparing', 'ready', 'ready']) expect((await act('kitchen', 'order.status', { id: o.id, to })).s).toBe(200)
    await new Promise(r => setTimeout(r, 400))
    expect((await call('/api/orders/' + d.token)).d.status).toBe('ready')
    expect((await call('/api/staff/state?view=floor', undefined, { cookie: C.server })).d.orders.find((x: any) => x.id === o.id).status).toBe('ready') // eslint-disable-line
    expect(await sql`select 1 from outbox where recipient = ${who.email} and body like ${'%' + d.token + '%'} and subject ilike '%prête%'`).toHaveLength(1)
    expect((await act('server', 'order.status', { id: o.id, to: 'collected' })).s).toBe(200)
  })
})

describe('Paiement', () => {
  it('ne valide une commande que sur un webhook signé, et une seule fois', async () => {
    await sql`insert into orders (token, status, name, slot_at, subtotal_cents, total_cents, payment_method, idempotency_key, stripe_session_id) values ('tok-pay', 'pending_payment', 'Carte', now() + interval '1 day', 1000, 1000, 'online', 'pay-key', 'cs_1')`
    const body = JSON.stringify({ id: 'evt_1', object: 'event', type: 'checkout.session.completed', data: { object: { id: 'cs_1', object: 'checkout.session', payment_intent: 'pi_1', payment_status: 'paid', metadata: { kind: 'order' } } } })
    const send = (sig: string) => fetch(U + '/api/stripe/webhook', { method: 'POST', body, headers: { 'stripe-signature': sig } })
    expect((await send('t=1,v1=faux')).status).toBe(400); expect((await sql`select status from orders where token = 'tok-pay'`)[0].status).toBe('pending_payment')
    const sig = Stripe.webhooks.generateTestHeaderString({ payload: body, secret: 'whsec_test' })
    expect((await send(sig)).status).toBe(200); expect(await (await send(sig)).json()).toMatchObject({ duplicate: true })
    expect((await sql`select status, payment_status from orders where token = 'tok-pay'`)[0]).toMatchObject({ status: 'new', payment_status: 'paid' })
  })
})

describe('Accès et administration', () => {
  it('chaque rôle reste dans son périmètre', async () => {
    expect((await call('/api/staff/state')).s).toBe(401); expect((await call('/api/staff/action', { name: 'product.price', input: {} })).s).toBe(401)
    expect((await act('server', 'product.price', { id: Number(plain.id), price_cents: 1 })).s).toBe(403); expect((await act('kitchen', 'resa.create', {})).s).toBe(403)
    expect((await act('manager', 'staff.save', { name: 'X', email: 'x@x.fr', role: 'admin', active: true, password: 'motdepasse12' })).s).toBe(403)
    for (const q of ['staff', 'journal']) expect((await call('/api/staff/data/' + q, undefined, { cookie: C.manager })).s).toBe(403)
    expect((await call('/api/staff/data/customers', undefined, { cookie: C.kitchen })).s).toBe(403)
    expect((await call('/api/staff/action', { name: 'collect.pause', input: { paused: true } }, { cookie: C.admin, headers: { origin: 'https://pirate.example' } })).s).toBe(403)
  })
  it('toutes les vues et tous les exports répondent', async () => {
    for (const q of ['dashboard', 'menu', 'media', 'resas?from=' + day + '&days=7', 'floor', 'orders', 'settings', 'commercial', 'customers', 'staff', 'journal', 'content', 'stats?days=30']) expect([q, (await call('/api/staff/data/' + q, undefined, { cookie: C.admin })).s]).toEqual([q, 200])
    for (const e of ['commandes', 'reservations', 'ventes', 'newsletter']) for (const f of ['csv', 'xlsx']) expect([e, f, (await call(`/api/staff/export/${e}.${f}?days=30`, undefined, { cookie: C.admin })).s]).toEqual([e, f, 200])
  })
  it('les modifications de prix et l’effacement d’un client laissent une trace', async () => {
    expect((await sql`select 1 from audit_log where action = 'product.price'`).length).toBeGreaterThan(0)
    const [c] = await sql`select id from customers where email = ${who.email}`; expect((await act('admin', 'customer.erase', { id: Number(c.id) })).s).toBe(200)
    expect(await sql`select 1 from reservations where email = ${who.email}`).toHaveLength(0); expect(await sql`select 1 from orders where email = ${who.email}`).toHaveLength(0)
  })
  it('l’effacement de la démo garde les vraies données', async () => {
    const [{ n }] = await sql`select count(*)::int n from orders where not demo`
    expect((await act('admin', 'demo.clear', { products: false, confirm: 'EFFACER' })).s).toBe(200)
    expect((await sql`select count(*) filter (where demo)::int d, count(*) filter (where not demo)::int n from orders`)[0]).toMatchObject({ d: 0, n })
  })
  it('une adresse inconnue répond 404, l’icône répond', async () => {
    for (const [p, code] of [['/favicon.ico', 200], ['/inconnu.php', 404], ['/inconnu', 404]] as const) expect([p, (await call(p)).s]).toEqual([p, code])
  })
  it('aucune table n’est lisible par l’API publique de Supabase', async () => { expect(await sql`select tablename from pg_tables where schemaname = 'public' and not rowsecurity`).toHaveLength(0) })
})
