import { handleSchedule } from '@vercel/schedules'
import { sql } from '@/lib/db'
import { runJobs } from '@/lib/jobs'
/** Déclenchée par Vercel Schedules toutes les 30 min : rappels, demandes d'avis, purge RGPD. */
export const POST = handleSchedule(async () => { await runJobs(); await sql`delete from rate_limits where resets_at < now()` })
