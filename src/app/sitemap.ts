import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/http'
export default function sitemap(): MetadataRoute.Sitemap { const b = siteUrl(); return ['', '/carte', '/reserver', '/commander', '/groupes'].map(p => ({ url: b + (p || '/'), changeFrequency: 'weekly', priority: p ? .8 : 1, alternates: { languages: { fr: b + (p || '/'), en: b + '/en' + p } } })) }
