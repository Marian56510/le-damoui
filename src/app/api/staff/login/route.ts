import { z } from 'zod'
import { handler, json } from '@/lib/http'
import { login, sameOrigin } from '@/lib/auth'
export const POST = handler(async (r: Request) => { await sameOrigin(); const i = z.object({ email: z.string().min(1).max(200), password: z.string().min(1).max(200) }).parse(await r.json()); return json(await login(i.email, i.password)) })
