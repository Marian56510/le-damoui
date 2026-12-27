// Applique les migrations SQL manquantes, puis les données de démonstration si la base est vide.
import postgres from 'postgres'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { seed } from './seed.mjs'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
if (existsSync(path.join(root, '.env.local'))) process.loadEnvFile(path.join(root, '.env.local'))
const url = process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL
if (!url) { console.error('Aucune base configurée (POSTGRES_URL ou DATABASE_URL).'); process.exit(1) }
const u = new URL(url)
const local = ['localhost', '127.0.0.1'].includes(u.hostname)
u.search = ''
const sql = postgres(u.toString(), { max: 1, prepare: false, ssl: local ? false : 'require', onnotice() {} })
try {
  await sql.begin(async tx => {
    await tx`select pg_advisory_xact_lock(5651015)`
    await tx`create table if not exists _migrations (name text primary key, at timestamptz not null default now())`
    await tx`alter table _migrations enable row level security`
    const done = new Set((await tx`select name from _migrations`).map(r => r.name))
    for (const f of readdirSync(path.join(root, 'db/migrations')).filter(f => f.endsWith('.sql')).sort()) {
      if (done.has(f)) continue
      await tx.unsafe(readFileSync(path.join(root, 'db/migrations', f), 'utf8'))
      await tx`insert into _migrations (name) values (${f})`
      console.log('migration appliquée :', f)
    }
    const [{ n }] = await tx`select count(*)::int n from settings`
    if (n === 0) { await seed(tx, process.env); console.log('données initiales chargées') }
  })
} finally { await sql.end() }
