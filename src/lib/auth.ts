import 'server-only'
import { cookies, headers } from 'next/headers'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { sql, AppError } from './db'
import type { Role } from './types'

const sc = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>
export async function hashPassword(p: string) { const s = randomBytes(16); return `scrypt$${s.toString('hex')}$${(await sc(p, s, 64)).toString('hex')}` }
async function verify(p: string, h: string) { const [, s, k] = h.split('$'); const a = await sc(p, Buffer.from(s, 'hex'), 64); return timingSafeEqual(a, Buffer.from(k, 'hex')) }
const sha = (t: string) => createHash('sha256').update(t).digest('hex')
export type Me = { id: number; name: string; role: Role }
const COOKIE = 'damoui_staff', DAYS = 14

export async function rateLimit(key: string, max: number, seconds: number) {
  const [r] = await sql`insert into rate_limits (key, count, resets_at) values (${key}, 1, now() + make_interval(secs => ${seconds}))
    on conflict (key) do update set count = case when rate_limits.resets_at < now() then 1 else rate_limits.count + 1 end, resets_at = case when rate_limits.resets_at < now() then excluded.resets_at else rate_limits.resets_at end returning count`
  if (r.count > max) throw new AppError('Trop de tentatives. Patientez quelques minutes.', 429, 'rate')
}
export async function clientIp() { const h = await headers(); return sha((h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0] || 'local') + 'damoui').slice(0, 24) }

const DUMMY = `scrypt$${'00'.repeat(16)}$${'00'.repeat(64)}`
export async function login(email: string, password: string): Promise<Me> {
  await rateLimit('login:' + await clientIp(), 20, 900)
  await rateLimit('login:' + email.toLowerCase(), 10, 900)
  const [u] = await sql`select * from staff where email = ${email.trim().toLowerCase()} and active`
  if (!(await verify(password, u?.pass_hash ?? DUMMY)) || !u) throw new AppError('Identifiant ou mot de passe incorrect.', 401)
  const t = randomBytes(32).toString('base64url')
  await sql`delete from sessions where expires_at < now()`
  await sql`insert into sessions (token_hash, staff_id, expires_at) values (${sha(t)}, ${u.id}, now() + make_interval(days => ${DAYS}))`
  ;(await cookies()).set(COOKIE, t, { httpOnly: true, secure: !!process.env.VERCEL, sameSite: 'lax', path: '/', maxAge: DAYS * 86400 })
  return { id: u.id, name: u.name, role: u.role }
}
export async function logout() { const c = await cookies(), t = c.get(COOKIE)?.value; if (t) await sql`delete from sessions where token_hash = ${sha(t)}`; c.delete(COOKIE) }
export async function me(): Promise<Me | null> {
  const t = (await cookies()).get(COOKIE)?.value
  if (!t) return null
  const [u] = await sql`select s.id, s.name, s.role from sessions x join staff s on s.id = x.staff_id where x.token_hash = ${sha(t)} and x.expires_at > now() and s.active`
  return u ? { id: u.id, name: u.name, role: u.role } : null
}
export async function need(...roles: Role[]): Promise<Me> {
  const u = await me()
  if (!u) throw new AppError('Session expirée. Reconnectez-vous.', 401, 'auth')
  if (roles.length && !roles.includes(u.role)) throw new AppError('Votre compte n’a pas accès à cette action.', 403, 'forbidden')
  return u
}
/** Refuse les requêtes d'écriture venues d'un autre site. */
export async function sameOrigin() {
  const h = await headers(), o = h.get('origin')
  if (o && new URL(o).host !== h.get('host')) throw new AppError('Origine refusée.', 403)
}
