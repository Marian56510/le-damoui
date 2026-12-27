import 'server-only'
import postgres from 'postgres'

function make() {
  const raw = process.env.POSTGRES_URL || process.env.DATABASE_URL
  if (!raw) throw new Error('Base de données non configurée : renseignez POSTGRES_URL ou DATABASE_URL.')
  const u = new URL(raw)
  const local = ['localhost', '127.0.0.1'].includes(u.hostname)
  u.search = '' // paramètres propres au pooler Supabase, inconnus du pilote
  return postgres(u.toString(), {
    // Une seule requête en vol par connexion : le pooler de Supabase (mode transaction) mélange les réponses des requêtes envoyées à la suite.
    max_pipeline: 1,
    max: local ? 10 : 5, idle_timeout: 20, connect_timeout: 10, prepare: false, ssl: local ? false : 'require',
    types: { bigint: { to: 20, from: [20], parse: (x: string) => Number(x), serialize: (x: number) => String(x) } },
  })
}
type Sql = ReturnType<typeof make>
const g = globalThis as unknown as { __sql?: Sql }
export const sql: Sql = new Proxy((() => {}) as unknown as Sql, {
  apply: (_t, _s, args) => ((g.__sql ??= make()) as unknown as (...a: unknown[]) => unknown)(...args),
  get: (_t, k) => { const s = (g.__sql ??= make()); const v = s[k as keyof Sql]; return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(s) : v },
})
/** Requête exécutable sur la connexion globale ou dans une transaction. */
export type Db = Sql
export const tx = <T>(fn: (db: Db) => Promise<T>): Promise<T> => sql.begin(t => fn(t as unknown as Db)) as Promise<T>
export class AppError extends Error { constructor(message: string, public status = 400, public code = 'invalid') { super(message) } }
