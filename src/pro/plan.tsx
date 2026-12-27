'use client'
import type { Resa, Table } from '@/lib/types'
export type Look = 'free' | 'reserved' | 'seated' | 'occupied' | 'dirty'
export const LOOKS: Record<Look, [string, string]> = { free: ['Disponible', '#1f8247'], reserved: ['Réservée', '#2563b8'], seated: ['Clients installés', '#b85c00'], occupied: ['Occupée', '#c0281b'], dirty: ['À nettoyer', '#66706a'] }
export const nextResa = (t: Table, resas: Resa[], now: number) => resas.filter(r => r.tables.includes(t.id) && ['confirmed', 'arrived'].includes(r.status) && +new Date(r.ends_at) > now).sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at))[0]
export const seatedResa = (t: Table, resas: Resa[]) => resas.find(r => r.status === 'seated' && r.tables.includes(t.id))
export const look = (t: Table, resas: Resa[], now: number): Look => { if (t.state !== 'free') return t.state; const n = nextResa(t, resas, now); return n && +new Date(n.starts_at) - now < 120 * 6e4 ? 'reserved' : 'free' }
export const label = (t: Table, all: Table[]) => t.merge_id ? all.filter(x => x.merge_id === t.merge_id).map(x => x.number).join('+') : t.number
