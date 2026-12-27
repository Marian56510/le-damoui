import 'server-only'
import { redirect } from 'next/navigation'
import { me } from './auth'
import type { Role } from './types'
export const HOME: Record<Role, string> = { admin: '/admin', manager: '/admin', server: '/salle', kitchen: '/cuisine' }
export async function guard(path: string, roles: Role[]) { const u = await me(); if (!u) redirect('/connexion?vers=' + path); if (!roles.includes(u.role)) redirect(HOME[u.role]); return u }
