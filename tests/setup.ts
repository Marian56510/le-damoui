// Lance le vrai serveur (build de production) sur une base de test vidée puis remplie avec les données de démonstration.
// Sécurité : refuse toute base dont le nom ne finit pas par « _test ».
import { spawn, execFileSync } from 'node:child_process'
import postgres from 'postgres'
export const DB = process.env.TEST_DATABASE_URL || 'postgres://damoui:damoui@localhost:5432/damoui_test'
export default async function () {
  if (!new URL(DB).pathname.endsWith('_test')) throw new Error('TEST_DATABASE_URL doit viser une base dont le nom finit par _test')
  const sql = postgres(DB, { max: 1, onnotice() {} })
  await sql`drop schema public cascade`; await sql`create schema public`; await sql.end()
  const env = { ...process.env, DATABASE_URL: DB, POSTGRES_URL: DB, POSTGRES_URL_NON_POOLING: DB, STRIPE_WEBHOOK_SECRET: 'whsec_test', STRIPE_SECRET_KEY: '', RESEND_API_KEY: '', PORT: '3100', NODE_ENV: 'production', SEED_ADMIN_PASSWORD: 'test-admin-1', SEED_MANAGER_PASSWORD: 'test-manager-1', SEED_SERVER_PASSWORD: 'test-server-1', SEED_KITCHEN_PASSWORD: 'test-kitchen-1' } as NodeJS.ProcessEnv
  execFileSync('node', ['scripts/migrate.mjs'], { env, stdio: 'inherit' })
  const p = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', '3100'], { env, stdio: 'inherit' })
  for (let i = 0; ; i++) { if (await fetch('http://localhost:3100/robots.txt').then(r => r.ok, () => false)) break; if (i > 100) throw new Error('Serveur de test injoignable. Avez-vous lancé « npm run build » ?'); await new Promise(r => setTimeout(r, 200)) }
  return () => { p.kill() }
}
