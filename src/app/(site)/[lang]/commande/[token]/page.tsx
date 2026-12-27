import { RoomPage } from '@/components/page-head'
import type { Lang } from '@/lib/types'
import { getSettings } from '@/lib/settings'
import { Tracker } from '@/components/tracker'
export const metadata = { title: 'Suivi de commande', robots: { index: false }, referrer: 'no-referrer' as const }
export default async function Page({ params }: { params: Promise<{ lang: string; token: string }> }) { const { lang, token } = await params; return <RoomPage place="mur"><Tracker token={token} lang={lang as Lang} phone={(await getSettings()).restaurant.phone} /></RoomPage> }
export const dynamic = 'force-dynamic'
