import { handler, json } from '@/lib/http'
import { need } from '@/lib/auth'
import { liveState } from '@/lib/queries'
import { today } from '@/lib/time'
import { AppError } from '@/lib/db'
export const GET = handler(async (r: Request) => {
  const u = await need(), p = new URL(r.url).searchParams, view = p.get('view') === 'floor' ? 'floor' : 'kitchen', d = p.get('day') || '', rev = p.get('rev')
  if (view === 'floor' && u.role === 'kitchen') throw new AppError('Votre compte n’a pas accès à la salle.', 403, 'forbidden')
  return json(await liveState(view, /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : today(), rev ? Number(rev) : null))
})
