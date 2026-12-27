import 'server-only'
import { sql, type Db } from './db'
import type { Settings } from './types'
export async function getSettings(db: Db = sql): Promise<Settings> {
  const rows = await db`select key, value from settings`
  return Object.fromEntries(rows.map(r => [r.key, r.value])) as unknown as Settings
}
