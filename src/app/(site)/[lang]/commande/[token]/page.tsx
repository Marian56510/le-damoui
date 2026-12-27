import type { Lang } from '@/lib/types'
import { getSettings } from '@/lib/settings'
import { Tracker } from '@/components/tracker'
export const metadata = { title: 'Suivi de commande', robots: { index: false }, referrer: 'no-referrer' as const }
export default async function Page({ params }: { params: Promise<{ lang: string; token: string }> }) { const { lang, token } = await params; return <div className="lime min-h-svh pt-[130px] pb-28"><div className="wrap"><Tracker token={token} lang={lang as Lang} phone={(await getSettings()).restaurant.phone} /></div></div> }
export const dynamic = 'force-dynamic'
