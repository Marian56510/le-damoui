import { handler, json } from '@/lib/http'
import { need } from '@/lib/auth'
import { runQuery } from '@/lib/queries'
export const GET = handler(async (r: Request, c: { params: Promise<{ name: string }> }) => json(await runQuery((await c.params).name, new URL(r.url).searchParams, await need())))
