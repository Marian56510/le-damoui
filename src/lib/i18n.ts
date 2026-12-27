import type { Lang } from './types'
export const isLang = (l: string): l is Lang => l === 'fr' || l === 'en'
export const tr = (l: Lang) => (fr: string, en: string) => l === 'en' ? en : fr
export const href = (l: Lang, p: string) => l === 'en' ? '/en' + (p === '/' ? '' : p) : p
export const pick = <T extends object>(o: T, k: string, l: Lang) => { const r = o as Record<string, string>; return (l === 'en' && r[k + '_en']) || r[k + '_fr'] || '' }
export const DAYS = { fr: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] }
