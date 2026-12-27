import { z } from 'zod'
import { handler, json } from '@/lib/http'
import { need, sameOrigin } from '@/lib/auth'
import { runAction } from '@/lib/actions'
export const POST = handler(async (r: Request) => { await sameOrigin(); const u = await need(), i = z.object({ name: z.string().max(60), input: z.unknown() }).parse(await r.json()); return json({ ok: true, data: await runAction(i.name, i.input ?? {}, u) }) })
