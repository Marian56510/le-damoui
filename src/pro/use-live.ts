'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { RealtimeClient } from '@supabase/realtime-js'
import { api, ApiError, newKey } from '@/lib/client'

type Job = { id: string; name: string; input: unknown }
export type Sync = 'ok' | 'offline' | 'sending'
export type Act = (name: string, input: unknown, opts?: { queue?: boolean; patch?: (s: any) => any; ok?: string }) => Promise<any> // eslint-disable-line
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') ?? d } catch { return d } }
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }

/**
 * État partagé des écrans de service.
 * - signal Supabase Realtime dès qu'il est disponible, interrogation régulière en secours ;
 * - dernière situation connue gardée sur l'appareil ;
 * - actions de service mises en file hors ligne, puis renvoyées une par une dans l'ordre.
 *   Elles sont toutes rejouables sans effet, donc jamais appliquées deux fois.
 */
export function useLive<T extends { rev: number; now: string }>(view: string, day: string, userId: number) {
  const K = `damoui-${view}-${userId}`, [state, setState] = useState<T | null>(null), [online, setOnline] = useState(true), [pending, setPending] = useState(0), [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null), [seen, setSeen] = useState(0)
  const q = useRef<Job[]>([]), busy = useRef(false), rev = useRef<number | null>(null), rt = useRef(false), dayRef = useRef(day); dayRef.current = day
  const say = useCallback((text: string, bad?: boolean) => setToast({ text, bad }), [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.bad ? 7000 : 2600); return () => clearTimeout(t) }, [toast])

  const pull = useCallback(async (force = false) => {
    if (q.current.length) return
    const d = dayRef.current
    try {
      const s = await api<T & { unchanged?: boolean }>(`/api/staff/state?view=${view}&day=${d}${!force && rev.current !== null ? '&rev=' + rev.current : ''}`)
      setOnline(true); setSeen(Date.now())
      if (s.unchanged || q.current.length || d !== dayRef.current) return
      rev.current = s.rev; setState(s); write(K, { s, at: Date.now() })
    } catch (e) { if ((e as ApiError).status === 401) location.href = '/connexion?vers=' + location.pathname; else if (!(e as ApiError).status || (e as ApiError).status >= 500) setOnline(false) }
  }, [K, view])

  const flush = useCallback(async () => {
    if (busy.current) return; busy.current = true
    while (q.current.length) {
      const j = q.current[0]
      try { await api('/api/staff/action', { name: j.name, input: j.input }) } catch (e) {
        const st = (e as ApiError).status
        if (!st || st >= 500) { setOnline(false); break }
        if (st === 401) { location.href = '/connexion?vers=' + location.pathname; break }
        say((e as Error).message, true)
      }
      setOnline(true); q.current = q.current.filter(x => x.id !== j.id); write(K + '-q', q.current); setPending(q.current.length)
    }
    busy.current = false; if (!q.current.length) { rev.current = null; pull(true) }
  }, [K, pull, say])

  useEffect(() => { const c = read<{ s: T } | null>(K, null); if (c?.s) setState(c.s); q.current = read<Job[]>(K + '-q', []); setPending(q.current.length); if (q.current.length) flush() }, [K, flush])
  useEffect(() => { rev.current = null; pull(true) }, [day, pull])
  useEffect(() => {
    let last = 0
    const i = setInterval(() => { if (document.hidden) return; if (q.current.length) { flush(); return } const n = Date.now(); if (n - last >= (rt.current ? 15000 : 4000)) { last = n; pull() } }, 1000)
    const on = () => { if (document.hidden) return; if (q.current.length) flush(); else pull() }, off = () => setOnline(false)
    addEventListener('online', on); addEventListener('offline', off); document.addEventListener('visibilitychange', on)
    return () => { clearInterval(i); removeEventListener('online', on); removeEventListener('offline', off); document.removeEventListener('visibilitychange', on) }
  }, [flush, pull])
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !key) return
    const c = new RealtimeClient(url.replace(/^http/, 'ws') + '/realtime/v1', { params: { apikey: key } }); let t: ReturnType<typeof setTimeout>
    c.channel('damoui').on('broadcast', { event: 'change' }, () => { clearTimeout(t); t = setTimeout(() => pull(), 120) }).subscribe(s => { rt.current = s === 'SUBSCRIBED' })
    return () => { clearTimeout(t); rt.current = false; c.disconnect() }
  }, [pull])
  useEffect(() => { if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {}) }, [])

  const act: Act = useCallback(async (name, input, o = {}) => {
    if (o.patch) setState(s => s && o.patch!(s))
    if (o.queue) { q.current = [...q.current, { id: newKey(), name, input }]; write(K + '-q', q.current); setPending(q.current.length); flush(); return true }
    try { const r = await api('/api/staff/action', { name, input }); if (o.ok) say(o.ok); rev.current = null; await pull(true); return r.data ?? true } catch (e) { say((e as Error).message, true); rev.current = null; pull(true); return false }
  }, [K, flush, pull, say])
  const sync: Sync = !online ? 'offline' : pending ? 'sending' : 'ok'
  return { state, act, sync, pending, toast, say, seen }
}
export function useNow(ms = 1000) { const [n, set] = useState(0); useEffect(() => { set(Date.now()); const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i) }, [ms]); return n }
export async function signOut() { try { await api('/api/staff/logout', {}) } finally { for (const k of Object.keys(localStorage)) if (/^damoui-(kitchen|floor)/.test(k)) localStorage.removeItem(k); navigator.serviceWorker?.controller?.postMessage('logout'); location.href = '/connexion' } }
