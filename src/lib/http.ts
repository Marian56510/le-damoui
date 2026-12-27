import 'server-only'
import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { AppError } from './db'
export const json = (d: unknown, status = 200) => NextResponse.json(d, { status, headers: { 'Cache-Control': 'no-store' } })
export function handler<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A): Promise<Response> => {
    try { return await fn(...a) } catch (e) {
      if (e instanceof AppError) return json({ error: e.message, code: e.code }, e.status)
      if (e instanceof ZodError) return json({ error: e.issues[0]?.message ?? 'Données invalides.', code: 'invalid', field: e.issues[0]?.path.join('.') }, 400)
      if (e instanceof SyntaxError) return json({ error: 'Requête illisible.' }, 400)
      console.error(e); return json({ error: 'Une erreur est survenue. Réessayez.' }, 500)
    }
  }
}
export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')
