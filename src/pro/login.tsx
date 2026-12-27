'use client'
import { Sign } from '@/components/sign'
import { View } from '@/components/room'
import { useState } from 'react'
import { api } from '@/lib/client'
import type { Role } from '@/lib/types'
export function LoginForm({ to }: { to: string }) {
  const [err, set] = useState(''), [busy, setB] = useState(false)
  return (
    <main className="relative isolate grid min-h-svh place-items-center overflow-hidden bg-ink p-5"><div aria-hidden className="absolute inset-0 -z-10 brightness-[.55]"><View place="soir" eager /></div>
      <form className="w-full max-w-[400px] rounded-[26px] bg-paper p-8" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget); setB(true); set(''); try { const u = await api<{ role: Role }>('/api/staff/login', { email: f.get('email'), password: f.get('password') }); location.href = to || { admin: '/admin', manager: '/admin', server: '/salle', kitchen: '/cuisine' }[u.role] } catch (x) { set((x as Error).message); setB(false) } }}>
        <h1 className="text-neon"><Sign className="h-[84px]" width={22} /><span className="sr-only">Dam’Oui</span></h1><p className="mt-2 text-ink-soft">Espace réservé à l’équipe du restaurant.</p>
        <label className="mt-7 block font-medium">Identifiant<input name="email" type="text" inputMode="email" autoComplete="username" required autoCapitalize="none" className="field mt-1.5 font-normal" /></label>
        <label className="mt-4 block font-medium">Mot de passe<input name="password" type="password" autoComplete="current-password" required className="field mt-1.5 font-normal" /></label>
        {err && <p role="alert" className="mt-4 text-neon">{err}</p>}<button disabled={busy} className="btn btn-ink mt-7 w-full">{busy ? 'Connexion…' : 'Se connecter'}</button>
      </form>
    </main>
  )
}
