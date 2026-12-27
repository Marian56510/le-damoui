import { handler, json } from '@/lib/http'
import { logout, sameOrigin } from '@/lib/auth'
export const POST = handler(async () => { await sameOrigin(); await logout(); return json({ ok: true }) })
