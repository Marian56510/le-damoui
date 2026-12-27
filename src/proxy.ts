import { NextResponse, type NextRequest } from 'next/server'
/** `/…` est la version française, `/en/…` l'anglaise. `/fr/…` redirige vers l'adresse canonique. */
export function proxy(r: NextRequest) {
  const u = r.nextUrl.clone(), p = u.pathname
  if (p === '/fr' || p.startsWith('/fr/')) { u.pathname = p.slice(3) || '/'; return NextResponse.redirect(u, 308) }
  if (p === '/en' || p.startsWith('/en/')) return NextResponse.next()
  u.pathname = '/fr' + (p === '/' ? '' : p)
  return NextResponse.rewrite(u)
}
export const config = { matcher: ['/((?!api|_next|admin|salle|cuisine|connexion|photos|icons|.*\\..*).*)'] }
