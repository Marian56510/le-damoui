'use client'
import Link from 'next/link'
import { useState } from 'react'
import type { Lang } from '@/lib/types'
import { href, tr } from '@/lib/i18n'
import { api } from '@/lib/client'
export function Newsletter({ lang }: { lang: Lang }) {
  const t = tr(lang), [st, set] = useState<'idle' | 'busy' | 'ok'>('idle'), [err, setErr] = useState('')
  if (st === 'ok') return <p role="status">{t('C’est noté. À bientôt dans votre boîte mail.', 'All set. See you in your inbox.')}</p>
  return (
    <form onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget); set('busy'); setErr(''); try { await api('/api/newsletter', { email: f.get('email'), consent: f.get('ok') === 'on' }); set('ok') } catch (x) { setErr((x as Error).message); set('idle') } }}>
      <label htmlFor="nl" className="block font-medium">{t('Recevoir les nouvelles du restaurant', 'Get news from the restaurant')}</label>
      <input id="nl" name="email" type="email" required autoComplete="email" placeholder={t('vous@exemple.fr', 'you@example.com')} className="field mt-3 text-ink" />
      <label className="mt-3 flex gap-3 text-[14px] text-plaster/80"><input type="checkbox" name="ok" required className="mt-1 size-5 shrink-0 accent-neon" /><span>{t('J’accepte de recevoir la lettre d’information. Désinscription à tout moment.', 'I agree to receive the newsletter. Unsubscribe at any time.')} <Link className="underline" href={href(lang, '/confidentialite')}>{t('En savoir plus', 'Learn more')}</Link></span></label>
      {err && <p role="alert" className="mt-2 text-[#ffb0a6]">{err}</p>}
      <button disabled={st === 'busy'} className="btn mt-4 bg-plaster text-ink hover:bg-white">{t('S’inscrire', 'Subscribe')}</button>
    </form>
  )
}
