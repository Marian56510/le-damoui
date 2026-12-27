import { redirect } from 'next/navigation'
import { me } from '@/lib/auth'
import { HOME } from '@/lib/guard'
import { LoginForm } from '@/pro/login'
export const metadata = { title: 'Connexion' }
export default async function Page({ searchParams }: { searchParams: Promise<{ vers?: string }> }) { const u = await me(), { vers } = await searchParams; if (u) redirect(HOME[u.role]); return <LoginForm to={['/admin', '/salle', '/cuisine'].includes(vers ?? '') ? vers! : ''} /> }
