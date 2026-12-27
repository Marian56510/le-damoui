export class ApiError extends Error { constructor(m: string, public status: number, public code?: string) { super(m) } }
export async function api<T = any>(url: string, body?: unknown, method?: string): Promise<T> { // eslint-disable-line
  let r: Response
  try { r = await fetch(url, { method: method ?? (body === undefined ? 'GET' : 'POST'), headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(20000) }) } catch { throw new ApiError('Connexion perdue. Vérifiez le réseau puis réessayez.', 0, 'network') }
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new ApiError(d.error ?? 'Une erreur est survenue. Réessayez.', r.status, d.code)
  return d
}
export const newKey = () => { const b = crypto.getRandomValues(new Uint8Array(18)); return Array.from(b, x => x.toString(16).padStart(2, '0')).join('') }
