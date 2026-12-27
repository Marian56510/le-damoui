import 'server-only'
import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { sql, tx, AppError, type Db } from './db'
import { assign, book, changeResa, lockDay, release, rethrowOverlap } from './booking'
import { getSettings } from './settings'
import { hashPassword, type Me } from './auth'
import { email, orderMail, resaMail } from './notify'
import { refund } from './stripe'
import { after } from 'next/server'
import { ALLERGENS, type Role } from './types'

type Def<S extends z.ZodType = z.ZodType> = { roles: Role[]; input: S; site?: boolean; quiet?: boolean; run: (i: z.infer<S>, u: Me) => Promise<unknown> }
const def = <S extends z.ZodType>(d: Def<S>) => d as unknown as Def
const ALL: Role[] = ['admin', 'manager', 'server', 'kitchen'], OPS: Role[] = ['admin', 'manager'], FLOOR: Role[] = ['admin', 'manager', 'server'], KITCHEN: Role[] = ['admin', 'manager', 'kitchen']
const id = z.number().int().positive(), uuid = z.uuid(), day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date invalide.'), time = z.string().regex(/^\d{2}:\d{2}$/, 'Heure invalide.')
const str = (n = 200) => z.string().trim().max(n), req = (label: string, n = 200) => str(n).min(1, `${label} est obligatoire.`)
const cents = z.number().int().min(0).max(1_000_000), optDay = day.nullable().or(z.literal('').transform(() => null))
const one = <T,>(r: readonly T[]) => { if (!r.length) throw new AppError('Élément introuvable. Actualisez la page.', 404); return r[0] }

const FLOW = ['new', 'accepted', 'preparing', 'ready', 'collected'] as const
const STAMP: Record<string, string> = { accepted: 'accepted_at', preparing: 'preparing_at', ready: 'ready_at', collected: 'collected_at' }

export const actions: Record<string, Def> = {
  // ---------- Commandes ----------
  'order.status': def({
    roles: ALL, quiet: true, input: z.object({ id: uuid, to: z.enum(FLOW), back: z.boolean().optional() }),
    run: async (i, u) => {
      if (u.role === 'server' && i.to !== 'collected' && i.to !== 'ready') throw new AppError('Seule la cuisine change ce statut.', 403)
      const r = await tx(async db => {
        const o = one(await db`select * from orders where id = ${i.id} for update`)
        if (['pending_payment', 'cancelled'].includes(o.status)) throw new AppError('Cette commande n’est pas active.', 409)
        const from = FLOW.indexOf(o.status), to = FLOW.indexOf(i.to)
        // Rejouer une action (perte de connexion, double appui) est sans effet.
        if (to === from || (to < from && !i.back)) return { o, changed: false }
        if (i.back) {
          const clear = Object.fromEntries(FLOW.slice(to + 1).map(s => [STAMP[s], null]))
          return { o: one(await db`update orders set ${db({ status: i.to, ...clear })} where id = ${i.id} returning *`), changed: false }
        }
        const stamps = Object.fromEntries(FLOW.slice(from + 1, to + 1).map(s => [STAMP[s], new Date()]))
        const [n] = await db`update orders set ${db({ status: i.to, ...stamps, ...(i.to === 'collected' && o.payment_method === 'onsite' ? { payment_status: 'paid' } : {}) })} where id = ${i.id} returning *`
        if (i.to === 'collected' && n.customer_id) { const s = await getSettings(db); if (s.features.loyalty) await db`update customers set points = points + ${Math.floor(n.total_cents / 100) * s.features.pointsPerEuro} where id = ${n.customer_id}` }
        return { o: n, changed: true }
      })
      if (r.changed && i.to === 'ready') after(() => orderMail(r.o, 'ready'))
      return { status: r.o.status }
    },
  }),
  'order.cancel': def({
    roles: ALL, input: z.object({ id: uuid, reason: str(200).default('') }),
    run: async (i, u) => {
      if (u.role === 'server') throw new AppError('Demandez à un responsable d’annuler la commande.', 403)
      const o = one(await sql`update orders set status = 'cancelled', cancelled_at = now(), cancel_reason = ${i.reason} where id = ${i.id} and status not in ('cancelled','collected') returning *`)
      after(() => orderMail(o, 'cancelled'))
      return { refund_needed: o.payment_status === 'paid' && o.payment_method === 'online' }
    },
  }),
  'order.refund': def({
    roles: OPS, input: z.object({ id: uuid, amount_cents: cents.min(1) }),
    run: async i => {
      const o = one(await sql`select * from orders where id = ${i.id}`)
      if (o.payment_method !== 'online' || !o.stripe_payment_intent) throw new AppError('Cette commande a été réglée sur place : remboursez-la depuis votre caisse.', 409)
      if (o.refunded_cents + i.amount_cents > o.total_cents) throw new AppError('Le montant dépasse ce qui a été payé.')
      await refund(o.stripe_payment_intent, i.amount_cents, `refund-${o.id}-${o.refunded_cents}-${i.amount_cents}`)
      const total = o.refunded_cents + i.amount_cents
      await sql`update orders set refunded_cents = ${total}, payment_status = ${total >= o.total_cents ? 'refunded' : 'partially_refunded'} where id = ${o.id}`
      after(() => orderMail(o, 'refunded'))
    },
  }),
  // ---------- Charge et disponibilités ----------
  'collect.pause': def({ roles: ALL, site: true, input: z.object({ paused: z.boolean() }), run: i => sql`update settings set value = jsonb_set(value, '{paused}', ${sql.json(i.paused)}), updated_at = now() where key = 'collect'` }),
  'collect.mode': def({ roles: ALL, site: true, input: z.object({ mode: z.enum(['normal', 'busy', 'saturated', 'suspended']) }), run: i => sql`update settings set value = jsonb_set(value, '{mode}', ${sql.json(i.mode)}), updated_at = now() where key = 'collect'` }),
  'product.available': def({ roles: ALL, site: true, input: z.object({ id, available: z.boolean() }), run: async i => { one(await sql`update products set available = ${i.available}, updated_at = now() where id = ${i.id} returning id`) } }),
  'option.available': def({ roles: KITCHEN, site: true, input: z.object({ id, available: z.boolean() }), run: async i => { one(await sql`update options set available = ${i.available} where id = ${i.id} returning id`) } }),
  // ---------- Réservations ----------
  'resa.create': def({
    roles: FLOOR, input: z.object({ date: day, time, party: z.number().int().min(1).max(200), name: req('Le nom'), phone: str(30).default(''), email: z.email('E-mail invalide.').or(z.literal('')).default(''), notes: str(500).default(''), allergies: str(300).default(''), high_chairs: z.number().int().min(0).max(10).default(0), area: z.enum(['indoor', 'terrace']).nullable().default(null), source: z.enum(['phone', 'walkin']), force: z.boolean().default(false), table_ids: z.array(id).optional(), idempotency_key: str(80).optional() }),
    run: async i => { const r = await book(i); if (!r.duplicate && i.source === 'phone' && r.resa.email) after(() => resaMail(r.resa, 'confirmed')); return { id: r.resa.id, tables: r.tables } },
  }),
  'resa.edit': def({ roles: FLOOR, input: z.object({ id: uuid, date: day, time, party: z.number().int().min(1).max(200), area: z.enum(['indoor', 'terrace']).nullable().default(null), notes: str(500).optional() }), run: async i => { const r = await changeResa(i.id, i, true); after(() => resaMail(r, 'changed')) } }),
  'resa.info': def({ roles: FLOOR, input: z.object({ id: uuid, name: req('Le nom'), phone: str(30), notes: str(500), allergies: str(300), high_chairs: z.number().int().min(0).max(10) }), run: async ({ id, ...r }) => { one(await sql`update reservations set ${sql(r)} where id = ${id} returning id`) } }),
  'resa.assign': def({
    roles: FLOOR, input: z.object({ id: uuid, table_ids: z.array(id).max(12) }),
    run: i => tx(async db => {
      const r = one(await db`select * from reservations where id = ${i.id} for update`)
      if (['done', 'cancelled', 'no_show'].includes(r.status)) throw new AppError('Cette réservation est terminée.', 409)
      const ids = i.table_ids.length ? (await db`select id from dining_tables where id in ${db(i.table_ids)} or merge_id in (select merge_id from dining_tables where id in ${db(i.table_ids)} and merge_id is not null)`).map(t => t.id) : []
      if (r.status === 'seated') {
        await db`update dining_tables set state = 'free', state_at = now() where id in (select table_id from reservation_tables where reservation_id = ${r.id}) and state in ('seated','occupied')`
        if (ids.length) await db`update dining_tables set state = 'seated', state_at = now() where id in ${db(ids)}`
      }
      await assign(db, r.id, ids, r.starts_at, r.ends_at)
    }).catch(rethrowOverlap),
  }),
  'resa.status': def({
    roles: FLOOR, input: z.object({ id: uuid, to: z.enum(['confirmed', 'arrived', 'seated', 'done', 'cancelled', 'no_show']) }),
    run: async i => {
      const r = await tx(async db => {
        const c = one(await db`select * from reservations where id = ${i.id} for update`)
        if (c.status === i.to) return { r: c, mail: false }
        const tables = (await db`select table_id from reservation_tables where reservation_id = ${i.id}`).map(t => t.table_id as number)
        if (i.to === 'seated') {
          if (!tables.length) throw new AppError('Attribuez d’abord une table.', 409, 'no_table')
          const busy = await db`select number from dining_tables where id in ${db(tables)} and state <> 'free'`
          if (busy.length && c.status !== 'seated') throw new AppError(`La table ${busy.map(b => b.number).join(' + ')} n’est pas encore libre.`, 409, 'busy')
          await db`update dining_tables set state = 'seated', state_at = now() where id in ${db(tables)}`
        }
        if (i.to === 'done') {
          if (tables.length) await db`update dining_tables set state = 'dirty', state_at = now() where id in ${db(tables)}`
          await release(db, i.id) // la table redevient réservable dès le départ des clients
        }
        if (['cancelled', 'no_show'].includes(i.to)) await release(db, i.id)
        if (['confirmed', 'arrived'].includes(i.to) && ['cancelled', 'no_show', 'done'].includes(c.status)) throw new AppError('Recréez la réservation : sa table a déjà été rendue.', 409)
        const [n] = await db`update reservations set status = ${i.to}, seated_at = case when ${i.to} = 'seated' then now() else seated_at end, cancelled_at = case when ${i.to} = 'cancelled' then now() else cancelled_at end where id = ${i.id} returning *`
        return { r: n, mail: i.to === 'cancelled' }
      })
      if (r.mail) after(() => resaMail(r.r, 'cancelled'))
    },
  }),
  'waitlist.add': def({ roles: FLOOR, input: z.object({ wanted_date: day, wanted_time: str(20).default(''), party: z.number().int().min(1).max(200), name: req('Le nom'), phone: str(30).default(''), email: str(200).default('') }), run: i => sql`insert into waitlist ${sql(i)}` }),
  'waitlist.status': def({ roles: FLOOR, input: z.object({ id, status: z.enum(['waiting', 'contacted', 'booked', 'closed']) }), run: i => sql`update waitlist set status = ${i.status} where id = ${i.id}` }),
  // ---------- Salle ----------
  'table.state': def({
    roles: FLOOR, quiet: true, input: z.object({ id, state: z.enum(['free', 'seated', 'occupied', 'dirty']) }),
    run: i => tx(async db => {
      const ids = (await db`select id from dining_tables where id = ${i.id} or merge_id = (select merge_id from dining_tables where id = ${i.id})`).map(t => t.id as number)
      const resa = await db`select distinct r.id from reservations r join reservation_tables rt on rt.reservation_id = r.id where rt.table_id in ${db(ids)} and r.status = 'seated'`
      const all = resa.length ? [...new Set([...ids, ...(await db`select table_id from reservation_tables where reservation_id in ${db(resa.map(r => r.id))}`).map(t => t.table_id as number)])] : ids
      if (['dirty', 'free'].includes(i.state) && resa.length) {
        await db`update reservations set status = 'done' where id in ${db(resa.map(r => r.id))}`
        await db`delete from reservation_tables where reservation_id in ${db(resa.map(r => r.id))}`
      }
      await db`update dining_tables set state = ${i.state}, state_at = now() where id in ${db(all)}`
    }),
  }),
  'table.save': def({
    roles: OPS, input: z.object({ id: id.optional(), area_id: id, number: req('Le numéro', 8), seats: z.number().int().min(1).max(30), x: z.number().int().min(0).max(2000), y: z.number().int().min(0).max(2000), w: z.number().int().min(50).max(500), h: z.number().int().min(50).max(500), shape: z.enum(['square', 'round']) }),
    run: async ({ id, ...t }) => id ? one(await sql`update dining_tables set ${sql(t)} where id = ${id} returning id`) : one(await sql`insert into dining_tables ${sql(t)} returning id`),
  }),
  'table.delete': def({
    roles: OPS, input: z.object({ id }),
    run: i => tx(async db => {
      if ((await db`select 1 from reservation_tables where table_id = ${i.id} and upper(period) > now() limit 1`).length) throw new AppError('Des réservations à venir utilisent cette table. Déplacez-les d’abord.', 409)
      await db`update dining_tables set active = false, merge_id = null where id = ${i.id}`
    }),
  }),
  'table.merge': def({
    roles: FLOOR, input: z.object({ ids: z.array(id).min(1).max(8), merge: z.boolean() }),
    run: i => tx(async db => {
      if (i.merge) {
        const a = await db`select distinct area_id from dining_tables where id in ${db(i.ids)}`
        if (a.length > 1 || i.ids.length < 2) throw new AppError('Choisissez au moins deux tables du même espace.')
        await db`update dining_tables set merge_id = ${Math.min(...i.ids)} where id in ${db(i.ids)}`
      } else await db`update dining_tables set merge_id = null where merge_id in (select merge_id from dining_tables where id in ${db(i.ids)})`
    }),
  }),
  'area.save': def({ roles: OPS, input: z.object({ id: id.optional(), name: req('Le nom', 60), kind: z.enum(['indoor', 'terrace']), open: z.boolean() }), run: async ({ id, ...a }) => id ? one(await sql`update areas set ${sql(a)} where id = ${id} returning id`) : one(await sql`insert into areas ${sql({ ...a, position: 99 })} returning id`) }),
  'area.open': def({ roles: FLOOR, input: z.object({ id, open: z.boolean() }), run: i => sql`update areas set open = ${i.open} where id = ${i.id}` }),
  'area.delete': def({ roles: OPS, input: z.object({ id }), run: async i => { if ((await sql`select 1 from dining_tables where area_id = ${i.id} and active limit 1`).length) throw new AppError('Supprimez d’abord les tables de cet espace.', 409); await sql`delete from areas where id = ${i.id}` } }),
  'message.send': def({ roles: ALL, quiet: true, input: z.object({ from: z.enum(['salle', 'cuisine']), text: req('Le message', 120) }), run: (i, u) => sql`insert into floor_messages (from_role, text, staff_name) values (${i.from}, ${i.text}, ${u.name})` }),
  'message.ack': def({ roles: ALL, quiet: true, input: z.object({ id }), run: i => sql`update floor_messages set ack_at = coalesce(ack_at, now()) where id = ${i.id}` }),
  // ---------- Carte ----------
  'category.save': def({ roles: OPS, site: true, input: z.object({ id: id.optional(), name_fr: req('Le nom', 60), name_en: str(60), visible: z.boolean() }), run: async ({ id, ...c }) => id ? one(await sql`update categories set ${sql(c)} where id = ${id} returning id`) : one(await sql`insert into categories ${sql({ ...c, position: 99 })} returning id`) }),
  'category.delete': def({ roles: OPS, site: true, input: z.object({ id }), run: async i => { if ((await sql`select 1 from products where category_id = ${i.id} and not archived limit 1`).length) throw new AppError('Déplacez ou retirez d’abord les plats de cette catégorie.', 409); await sql`update categories set visible = false where id = ${i.id}`; await sql`delete from categories c where id = ${i.id} and not exists (select 1 from products where category_id = c.id)` } }),
  'order.categories': def({ roles: OPS, site: true, input: z.object({ ids: z.array(id) }), run: i => tx(async db => { for (const [n, x] of i.ids.entries()) await db`update categories set position = ${n} where id = ${x}` }) }),
  'order.products': def({ roles: OPS, site: true, input: z.object({ ids: z.array(id) }), run: i => tx(async db => { for (const [n, x] of i.ids.entries()) await db`update products set position = ${n} where id = ${x}` }) }),
  'product.price': def({ roles: OPS, site: true, input: z.object({ id, price_cents: cents }), run: async i => { one(await sql`update products set price_cents = ${i.price_cents}, demo = false, updated_at = now() where id = ${i.id} returning id`) } }),
  'product.save': def({
    roles: OPS, site: true,
    input: z.object({
      id: id.optional(), category_id: id, name_fr: req('Le nom', 80), name_en: str(80), desc_fr: str(400), desc_en: str(400), price_cents: cents, image_url: str(300).regex(/^(\/photos\/|\/api\/media\/)[\w./-]+$/).nullable(), allergens: z.array(z.enum(Object.keys(ALLERGENS) as [string, ...string[]])),
      vegetarian: z.boolean(), vegan: z.boolean(), gluten_free: z.boolean(), origin: str(120), available: z.boolean(), takeaway: z.boolean(), dine_in: z.boolean(), suggestion: z.boolean(), signature: z.boolean(), daily: z.boolean(), heavy: z.boolean(), upsell: z.boolean(), is_menu: z.boolean(),
      groups: z.array(z.object({ name_fr: req('Le nom du choix', 60), name_en: str(60), min: z.number().int().min(0).max(10), max: z.number().int().min(1).max(10), options: z.array(z.object({ name_fr: req('Le nom de l’option', 60), name_en: str(60), price_cents: cents, available: z.boolean() })).min(1, 'Ajoutez au moins une option.') }).refine(g => g.max >= g.min, 'Le maximum doit dépasser le minimum.')),
    }),
    run: ({ id, groups, ...p }) => tx(async db => {
      const row = { ...p, demo: false, updated_at: new Date() }
      const r = one(id ? await db`update products set ${db(row)} where id = ${id} returning id` : await db`insert into products ${db({ ...row, position: 999 })} returning id`)
      await db`delete from option_groups where product_id = ${r.id}`
      for (const [n, { options, ...g }] of groups.entries()) {
        const [gr] = await db`insert into option_groups ${db({ ...g, product_id: r.id, position: n })} returning id`
        for (const [k, o] of options.entries()) await db`insert into options ${db({ ...o, group_id: gr.id, position: k })}`
      }
      return { id: r.id }
    }),
  }),
  'product.archive': def({ roles: OPS, site: true, input: z.object({ id }), run: i => sql`update products set archived = true, available = false where id = ${i.id}` }),
  'media.delete': def({ roles: OPS, input: z.object({ id: uuid }), run: async i => { const u = '/api/media/' + i.id; if ((await sql`select 1 from products where image_url = ${u} and not archived union all select 1 from settings where value::text like ${'%' + u + '%'} limit 1`).length) throw new AppError('Cette photo est utilisée sur le site. Remplacez-la d’abord.', 409); await sql`delete from media where id = ${i.id}` } }),
  // ---------- Établissement ----------
  'settings.save': def({
    roles: OPS, site: true, input: z.object({ key: z.enum(['restaurant', 'hours', 'reservations', 'collect', 'features', 'privacy', 'content', 'demo']), value: z.record(z.string(), z.any()) }),
    run: async (i, u) => {
      if (['privacy', 'demo'].includes(i.key) && u.role !== 'admin') throw new AppError('Réservé à l’administrateur.', 403)
      const sv = z.array(z.object({ name: req('Le nom du service', 40), open: time, last: time, close: time }).refine(s => s.open <= s.last && s.last <= s.close, 'L’ordre doit être : ouverture, dernière réservation, fermeture.')).max(4)
      const n = z.number().int().min(0), schema: Record<string, z.ZodType> = {
        hours: z.object({ confirmed: z.boolean(), weekly: z.record(z.string().regex(/^[0-6]$/), sv) }),
        reservations: z.object({ enabled: z.boolean(), slotMinutes: n.min(5).max(120), durations: z.object({ small: n.min(15).max(600), medium: n.min(15).max(600), large: n.min(15).max(600) }), maxOnlineParty: n.min(1), maxCoversPerService: n, maxCoversPerSlot: n, minNoticeMinutes: n, daysAhead: n.min(1).max(365), depositEnabled: z.boolean(), depositFromParty: n.min(1), depositCentsPerGuest: n, reminders: z.boolean() }),
        collect: z.object({ enabled: z.boolean(), paused: z.boolean(), mode: z.enum(['normal', 'busy', 'saturated', 'suspended']), slotMinutes: n.min(5).max(120), daysAhead: n.max(30), minOrderCents: n, onsitePayment: z.boolean(), onlinePayment: z.boolean(), modes: z.record(z.enum(['normal', 'busy', 'saturated', 'suspended']), z.object({ prep: n.max(600), perSlot: n.max(200), hideHeavy: z.boolean() })) }),
        privacy: z.object({ retentionMonths: n.min(1).max(60) }), demo: z.object({ enabled: z.boolean() }),
      }
      const [cur] = await sql`select value from settings where key = ${i.key}`
      const merged = { ...(cur?.value ?? {}), ...i.value }, v = schema[i.key]?.parse(merged) ?? merged
      if (JSON.stringify(v).length > 60_000) throw new AppError('Contenu trop long.')
      await sql`update settings set value = ${sql.json(v as never)}, updated_at = now() where key = ${i.key}`
    },
  }),
  'closure.save': def({ roles: OPS, site: true, input: z.object({ date_from: day, date_to: day, time_from: time.nullable(), time_to: time.nullable(), scope: z.enum(['all', 'reservations', 'collect']), reason: str(120) }).refine(c => c.date_to >= c.date_from, 'La date de fin précède la date de début.'), run: i => sql`insert into closures ${sql(i)}` }),
  'closure.delete': def({ roles: OPS, site: true, input: z.object({ id }), run: i => sql`delete from closures where id = ${i.id}` }),
  'review.save': def({ roles: OPS, site: true, input: z.object({ id: id.optional(), author: req('L’auteur', 80), quote: req('L’avis', 500), source: req('La source', 80), url: z.url({ protocol: /^https$/, message: 'Lien invalide.' }).or(z.literal('')), reviewed_on: optDay, visible: z.boolean() }), run: async ({ id, ...r }) => id ? one(await sql`update reviews set ${sql(r)} where id = ${id} returning id`) : one(await sql`insert into reviews ${sql({ ...r, position: 99 })} returning id`) }),
  'review.delete': def({ roles: OPS, site: true, input: z.object({ id }), run: i => sql`delete from reviews where id = ${i.id}` }),
  // ---------- Commercial ----------
  'promo.save': def({ roles: OPS, input: z.object({ id: id.optional(), code: req('Le code', 30).transform(c => c.toUpperCase().replace(/\s/g, '')), label: str(120), kind: z.enum(['percent', 'amount']), value: z.number().int().min(1), min_cents: cents, starts_on: optDay, ends_on: optDay, max_uses: z.number().int().min(1).nullable(), active: z.boolean() }).refine(p => p.kind !== 'percent' || p.value <= 100, 'Une remise ne dépasse pas 100 %.'), run: async ({ id, ...p }) => id ? one(await sql`update promos set ${sql(p)} where id = ${id} returning id`) : one(await sql`insert into promos ${sql(p)} returning id`) }),
  'promo.delete': def({ roles: OPS, input: z.object({ id }), run: i => sql`delete from promos where id = ${i.id}` }),
  'offer.save': def({ roles: OPS, site: true, input: z.object({ id: id.optional(), title_fr: req('Le titre', 100), title_en: str(100), body_fr: str(800), body_en: str(800), starts_on: optDay, ends_on: optDay, active: z.boolean() }), run: async ({ id, ...p }) => id ? one(await sql`update offers set ${sql(p)} where id = ${id} returning id`) : one(await sql`insert into offers ${sql(p)} returning id`) }),
  'offer.delete': def({ roles: OPS, site: true, input: z.object({ id }), run: i => sql`delete from offers where id = ${i.id}` }),
  'gift.create': def({ roles: OPS, input: z.object({ amount_cents: cents.min(100), recipient: str(80), buyer: str(80), email: z.email('E-mail invalide.').or(z.literal('')).default('') }), run: async i => {
    const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', code = 'OUI-' + Array.from(randomBytes(10), b => a[b % a.length]).join('').replace(/(.{5})/, '$1-')
    const [g] = await sql`insert into gift_cards (code, initial_cents, balance_cents, recipient, buyer, expires_on) values (${code}, ${i.amount_cents}, ${i.amount_cents}, ${i.recipient}, ${i.buyer}, current_date + 365) returning *`
    if (i.email) after(() => email(i.email, 'Votre carte cadeau Dam’Oui', 'gift', [`Une table vous attend${i.recipient ? ', ' + i.recipient : ''}.`, `Code : ${code}`, `Montant : ${(i.amount_cents / 100).toFixed(2).replace('.', ',')} €, valable un an au restaurant.`]))
    return g
  } }),
  'gift.debit': def({ roles: FLOOR, input: z.object({ id, amount_cents: cents.min(1) }), run: async i => { if (!(await sql`update gift_cards set balance_cents = balance_cents - ${i.amount_cents} where id = ${i.id} and balance_cents >= ${i.amount_cents} and (expires_on is null or expires_on >= current_date) returning id`).length) throw new AppError('Solde insuffisant ou carte expirée.', 409) } }),
  'request.handle': def({ roles: OPS, input: z.object({ id, status: z.enum(['new', 'handled']) }), run: i => sql`update requests set status = ${i.status} where id = ${i.id}` }),
  // ---------- Clients ----------
  'customer.save': def({ roles: OPS, input: z.object({ id, name: req('Le nom', 100), phone: str(30), notes: str(1000), birthday: optDay, points: z.number().int().min(0) }), run: async ({ id, ...c }) => { one(await sql`update customers set ${sql(c)} where id = ${id} returning id`) } }),
  'customer.erase': def({ roles: ['admin'], input: z.object({ id }), run: i => tx(async db => {
    const c = one(await db`select * from customers where id = ${i.id}`)
    await db`update orders set name = 'Client effacé', phone = '', email = '', notes = '', allergies = '', customer_id = null where customer_id = ${i.id}`
    await db`update reservations set name = 'Client effacé', phone = '', email = '', notes = '', allergies = '', occasion = '', customer_id = null where customer_id = ${i.id}`
    if (c.email) { await db`delete from newsletter where email = ${c.email}`; await db`delete from outbox where recipient = ${c.email}` }
    if (c.phone) await db`delete from outbox where recipient = ${c.phone}`
    await db`delete from customers where id = ${i.id}`
  }) }),
  // ---------- Équipe ----------
  'staff.save': def({
    roles: ['admin'], input: z.object({ id: id.optional(), name: req('Le nom', 80), email: z.email('E-mail invalide.').transform(e => e.toLowerCase()), role: z.enum(['admin', 'manager', 'server', 'kitchen']), active: z.boolean(), password: z.string().max(200).optional() }),
    run: async ({ id, password, ...s }, u) => {
      if (password && password.length < 10) throw new AppError('Le mot de passe doit compter au moins 10 caractères.')
      if (!id && !password) throw new AppError('Choisissez un mot de passe.')
      if (id === u.id && (s.role !== 'admin' || !s.active)) throw new AppError('Vous ne pouvez pas retirer vos propres droits.')
      const row = { ...s, ...(password ? { pass_hash: await hashPassword(password) } : {}) }
      if (id) { one(await sql`update staff set ${sql(row)} where id = ${id} returning id`); if (id !== u.id && (password || !s.active)) await sql`delete from sessions where staff_id = ${id}` }
      else await sql`insert into staff ${sql(row)}`
    },
  }),
  // ---------- Données ----------
  'demo.clear': def({
    roles: ['admin'], site: true, input: z.object({ products: z.boolean(), confirm: z.literal('EFFACER', 'Tapez EFFACER pour confirmer.') }),
    run: i => tx(async db => {
      const o = await db`delete from orders where demo`, r = await db`delete from reservations where demo`
      await db`delete from promos where code = 'DEMO10'`
      if (i.products) { await db`update products set archived = true, available = false where demo` }
      return { orders: o.count, reservations: r.count }
    }),
  }),
  'sales.import': def({ roles: OPS, input: z.object({ rows: z.array(z.object({ day, total_cents: z.number().int(), covers: z.number().int().nullable() })).min(1, 'Aucune ligne lisible.').max(2000) }), run: i => tx(async db => { for (const r of i.rows) await db`insert into external_sales ${db(r)} on conflict (day) do update set total_cents = excluded.total_cents, covers = excluded.covers, imported_at = now()` }) }),
}

export async function runAction(name: string, input: unknown, u: Me) {
  const a = Object.hasOwn(actions, name) ? actions[name] : null
  if (!a) throw new AppError('Action inconnue.', 404)
  if (!a.roles.includes(u.role)) throw new AppError('Votre compte n’a pas accès à cette action.', 403, 'forbidden')
  const i = a.input.parse(input)
  let out: unknown
  try { out = await a.run(i, u) } catch (e) { if ((e as { code?: string }).code === '23505') throw new AppError('Cette valeur existe déjà.', 409); throw e }
  if (!a.quiet) {
    const d = { ...(i as Record<string, unknown>) }; delete d.password; for (const k of ['email', 'phone', 'allergies', 'notes']) delete d[k]
    await sql`insert into audit_log (staff_id, staff_name, action, detail) values (${u.id}, ${u.name}, ${name}, ${sql.json(JSON.parse(JSON.stringify(d).slice(0, 4000).length < 4000 ? JSON.stringify(d) : '{}'))})`
  }
  if (a.site) revalidatePath('/', 'layout')
  return Array.isArray(out) ? null : out ?? null
}
export { lockDay, type Db }
