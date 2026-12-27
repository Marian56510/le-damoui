'use client'
import { Sign } from '@/components/sign'
import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '@/lib/client'
import type { Role } from '@/lib/types'
import { signOut } from './use-live'
import { I, Icon, Toast } from './ui'
import { Dashboard, OrdersAdmin, Planning, Stats } from './admin-ops'
import { FloorEditor, MediaLib, MenuAdmin, QrCode } from './admin-menu'
import { Commercial, Content, Customers, Hours, Journal, Params, Team } from './admin-house'

export type Ctx = { me: { id: number; name: string; role: Role }; act: (name: string, input: unknown, ok?: string) => Promise<any>; say: (t: string, bad?: boolean) => void; go: (m: string) => void; qr: string; url: string } // eslint-disable-line
/** Charge une vue et la recharge après chaque modification. */
export function useData<T>(name: string, params = '', every = 0) {
  const [d, set] = useState<T | null>(null), [err, setErr] = useState('')
  const load = useCallback(() => api<T>(`/api/staff/data/${name}${params ? '?' + params : ''}`).then(x => { set(x); setErr('') }).catch((e: ApiError) => { if (e.status === 401) location.href = '/connexion?vers=/admin'; setErr(e.message) }), [name, params])
  useEffect(() => { load(); if (!every) return; const i = setInterval(() => !document.hidden && load(), every); return () => clearInterval(i) }, [load, every])
  return { d, err, load, set }
}
export const Wait = ({ err }: { err: string }) => <p className="py-20 text-center text-[18px] text-ink-soft">{err || 'Chargement…'}</p>
const MODS: [string, string, (c: Ctx) => React.ReactNode, boolean?][] = [
  ['accueil', 'Tableau de bord', c => <Dashboard c={c} />], ['reservations', 'Réservations', c => <Planning c={c} />], ['commandes', 'Commandes', c => <OrdersAdmin c={c} />], ['carte', 'Carte et menus', c => <MenuAdmin c={c} />], ['photos', 'Photographies', c => <MediaLib c={c} />], ['plan', 'Plan de salle', c => <FloorEditor c={c} />],
  ['horaires', 'Horaires et fermetures', c => <Hours c={c} />], ['commercial', 'Promotions et demandes', c => <Commercial c={c} />], ['clients', 'Clients', c => <Customers c={c} />], ['contenus', 'Contenus du site', c => <Content c={c} />], ['statistiques', 'Statistiques', c => <Stats c={c} />], ['qr', 'QR Code de la carte', c => <QrCode c={c} />], ['parametres', 'Paramètres', c => <Params c={c} />], ['equipe', 'Équipe', c => <Team c={c} />, true], ['journal', 'Journal', c => <Journal c={c} />, true],
]
export function Admin({ me, qr, url }: { me: Ctx['me']; qr: string; url: string }) {
  const [m, set] = useState('accueil'), [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null), [menu, setMenu] = useState(false)
  useEffect(() => { const f = () => set(location.hash.slice(1) || 'accueil'); f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {}) }, [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.bad ? 7000 : 2600); return () => clearTimeout(t) }, [toast])
  const say = useCallback((text: string, bad?: boolean) => setToast({ text, bad }), [])
  const act = useCallback(async (name: string, input: unknown, ok = 'Enregistré') => { try { const r = await api('/api/staff/action', { name, input }); if (ok) say(ok); return r.data ?? true } catch (e) { if ((e as ApiError).status === 401) location.href = '/connexion?vers=/admin'; say((e as Error).message, true); return false } }, [say])
  const mods = MODS.filter(x => !x[3] || me.role === 'admin'), cur = mods.find(x => x[0] === m) ?? mods[0], c: Ctx = { me, act, say, qr, url, go: x => { location.hash = x } }
  const nav = <><p className="px-3 text-linen"><Sign className="h-[60px]" width={24} /><span className="sr-only">Dam’Oui</span></p><nav className="mt-5 space-y-0.5" aria-label="Modules">{mods.map(([k, l]) => <a key={k} href={'#' + k} onClick={() => setMenu(false)} aria-current={k === cur[0] ? 'page' : undefined} className="flex min-h-11 items-center rounded-xl px-3 font-medium text-white/80 hover:bg-white/10 aria-[current=page]:bg-white aria-[current=page]:font-bold aria-[current=page]:text-ink">{l}</a>)}</nav>
    <div className="mt-6 space-y-0.5 border-t border-white/15 pt-4">{[['/salle', 'Écran salle'], ['/cuisine', 'Écran cuisine'], ['/', 'Voir le site']].map(([h, l]) => <a key={h} href={h} target="_blank" className="flex min-h-11 items-center rounded-xl px-3 text-white/80 hover:bg-white/10">{l}</a>)}<button onClick={signOut} className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-white/80 hover:bg-white/10">Se déconnecter ({me.name})</button></div></>
  return (
    <div className="lg:grid lg:min-h-svh lg:grid-cols-[256px_1fr]">
      <aside className="no-print sticky top-0 hidden h-svh overflow-y-auto bg-ink p-4 lg:block">{nav}</aside>
      <header className="no-print sticky top-0 z-30 flex items-center gap-3 bg-ink px-4 py-2 text-white lg:hidden"><button onClick={() => setMenu(!menu)} aria-expanded={menu} className="inline-flex min-h-12 items-center gap-2 font-bold"><Icon d={menu ? I.x : 'M4 7h16M4 12h16M4 17h16'} />{cur[1]}</button></header>
      {menu && <div className="fixed inset-0 top-16 z-30 overflow-y-auto bg-ink p-4 lg:hidden">{nav}</div>}
      <main className="min-w-0 p-4 pb-24 md:p-8"><h1 className="font-sans! mb-6 hidden text-[32px] font-bold tracking-tight lg:block">{cur[1]}</h1>{cur[2](c)}</main><Toast t={toast} />
    </div>
  )
}
export const Card = ({ title, children, className = '', aside }: { title?: string; children: React.ReactNode; className?: string; aside?: React.ReactNode }) => <section className={`rounded-[20px] bg-white p-5 shadow-sm ring-1 ring-ink/8 ${className}`}>{(title || aside) && <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-sans! text-[20px] font-bold tracking-normal">{title}</h2>{aside}</div>}{children}</section>
export const Btn = ({ kind = 'line', className = '', ...p }: { kind?: 'ink' | 'line' | 'red' } & React.ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" {...p} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold disabled:opacity-45 ${kind === 'ink' ? 'bg-ink text-white hover:bg-ivy' : kind === 'red' ? 'bg-[#b3261a] text-white' : 'ring-1 ring-ink/25 hover:bg-ink/5'} ${className}`} />
export const Fld = ({ l, hint, children, className = '' }: { l: string; hint?: string; children: React.ReactNode; className?: string }) => <label className={`block ${className}`}><span className="mb-1 block font-semibold">{l}</span>{children}{hint && <span className="mt-1 block text-[14px] text-ink-soft">{hint}</span>}</label>
export const Toggle = ({ l, on, set, hint }: { l: string; on: boolean; set: (v: boolean) => void; hint?: string }) => <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex min-h-12 w-full items-center justify-between gap-4 text-left"><span><span className="block font-medium">{l}</span>{hint && <span className="block text-[14px] text-ink-soft">{hint}</span>}</span><span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-[#1f8247]' : 'bg-ink/30'}`}><span className={`absolute top-1 size-5 rounded-full bg-white transition-all ${on ? 'left-6' : 'left-1'}`} /></span></button>
export const Num = ({ v, set, min = 0, step = 1, unit }: { v: number; set: (n: number) => void; min?: number; step?: number; unit?: string }) => <span className="flex items-center gap-2"><input type="number" min={min} step={step} value={v} onChange={e => set(Number(e.target.value))} className="field num !w-28" />{unit}</span>
export const Money = ({ c, set, ...p }: { c: number; set: (n: number) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) => { const [t, sT] = useState((c / 100).toFixed(2).replace('.', ',')); return <span className="flex items-center gap-2"><input {...p} inputMode="decimal" value={t} onChange={e => { sT(e.target.value); const n = Math.round(parseFloat(e.target.value.replace(',', '.')) * 100); if (Number.isFinite(n) && n >= 0) set(n) }} className="field num !w-28" />€</span> }
