import type { MetadataRoute } from 'next'
import { getSettings } from '@/lib/settings'
import { siteUrl } from '@/lib/http'
export const revalidate = 300
/** En démonstration, les pages portent « noindex » : les robots doivent pouvoir les lire pour en tenir compte. */
export default async function robots(): Promise<MetadataRoute.Robots> { const s = await getSettings(); return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/salle', '/cuisine', '/connexion', '/api/', '/commande/', '/reservation/'] }, sitemap: s.demo.enabled ? undefined : siteUrl() + '/sitemap.xml' } }
