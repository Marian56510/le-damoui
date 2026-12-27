import '../globals.css'
import type { Metadata, Viewport } from 'next'
export const metadata: Metadata = { title: { default: 'Équipe Dam’Oui', template: '%s | Équipe Dam’Oui' }, robots: { index: false, follow: false }, icons: { icon: '/icons/icon.svg' } }
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }
export const dynamic = 'force-dynamic'
export default function L({ children }: { children: React.ReactNode }) { return <html lang="fr"><body className="bg-[#f1f3f0] text-[16px]">{children}</body></html> }
