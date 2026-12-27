import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getSettings } from '@/lib/settings'
import { getMenu } from '@/lib/menu'
import { sql } from '@/lib/db'
import { DAYS, href, isLang, pick, tr } from '@/lib/i18n'
import type { Lang } from '@/lib/types'
import { Hero } from '@/components/hero'
import { Gallery, Lieu, MapBox, Reviews, Signatures, Slate } from '@/components/home-parts'
import { Words } from '@/components/motion'
import { Room } from '@/components/room'
import { today } from '@/lib/time'

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang
  if (!isLang(lang)) notFound()
  const t = tr(lang)
  const [s, { products }, reviews, offers] = await Promise.all([getSettings(), getMenu(), sql`select id, author, quote, source, url from reviews where visible order by position, id limit 8`, sql`select id, title_fr, title_en, body_fr, body_en from offers where active and (starts_on is null or starts_on <= ${today()}) and (ends_on is null or ends_on >= ${today()}) order by position, id`])
  const r = s.restaurant, live = products.filter(p => p.available)
  const facts = [t('Terrasse', 'Terrace'), t('Accès fauteuil roulant', 'Wheelchair access'), t('Chaise haute et table à langer', 'High chair and changing table'), t('Jeux pour enfants', 'Children’s games'), t('Menus enfant, végétarien, vegan et sans gluten', 'Children’s, vegetarian, vegan and gluten-free menus'), t('Wi-Fi', 'Wi-Fi')]
  return (
    <>
      <Hero lang={lang} image={s.content.hero_image} tagline={pick(r, 'tagline', lang)} story={pick(s.content, 'story', lang)} />
      <Signatures lang={lang} items={live.filter(p => p.signature).slice(0, 5)} />
      <Slate lang={lang} daily={live.find(p => p.daily)} items={live.filter(p => p.suggestion).slice(0, 5)} />
      {s.features.offers && offers.map(o => <section key={o.id} className="bg-ivy py-16 text-linen"><div className="wrap grid gap-4 md:grid-cols-2"><h2 className="text-[clamp(30px,4vw,54px)]">{pick(o, 'title', lang)}</h2><p className="text-[19px] whitespace-pre-line">{pick(o, 'body', lang)}</p></div></section>)}
      <Lieu lang={lang} text={pick(s.content, 'place', lang)} facts={facts} />
      <Gallery lang={lang} items={s.content.gallery} illustration={s.content.photos_are_illustrations} />
      <Reviews lang={lang} items={reviews as never} />
      <Room id="infos" place="terrasse" label="venir" shade="bg-gradient-to-r from-walnut/72 via-walnut/25 to-transparent max-md:bg-gradient-to-b max-md:from-transparent max-md:via-walnut/35 max-md:via-45% max-md:to-walnut/90 max-md:to-85%" className="pt-[62svh] pb-28 md:pt-40 md:pb-40">
        <div className="wrap">
          <div className="md:min-h-[78svh] md:max-w-[52%]">
            <h2 id="venir" className="text-[clamp(42px,6vw,88px)]"><Words text={t('Venez comme vous êtes, sable compris', 'Come as you are, sand included')} /></h2>
            <div className="mt-10 max-w-[460px] portrait:rounded-[14px] portrait:bg-walnut/80 portrait:p-5 portrait:backdrop-blur-md"><table className="num w-full text-[17px]"><caption className="sr-only">{t('Horaires', 'Opening hours')}</caption><tbody>{[1, 2, 3, 4, 5, 6, 0].map(d => <tr key={d} className="border-b border-linen/25"><th scope="row" className="py-2.5 text-left font-medium">{DAYS[lang][d]}</th><td className="py-2.5 text-right">{s.hours.weekly[d]?.length ? s.hours.weekly[d].map(x => `${x.open}–${x.close}`).join('  /  ') : t('Fermé', 'Closed')}</td></tr>)}</tbody></table>
            {!s.hours.confirmed && <p className="mt-3 text-[15px]">{t('Horaires indicatifs, à confirmer par téléphone.', 'Indicative hours, please confirm by phone.')}</p>}</div>
          </div>
          <div className="mt-16 grid gap-3 md:grid-cols-[1fr_1.35fr] md:gap-0">
            <div className="sheet p-7 md:rounded-r-none md:p-11">
              <p className="font-display text-[30px] leading-tight md:text-[38px]">{t('Nous trouver', 'Find us')}</p>
              <address className="mt-5 text-[19px] not-italic">{r.address}<br />{r.postcode} {r.city}<br /><a className="link" href={'tel:' + r.phone.replace(/\s/g, '')}>{r.phone}</a><br /><a className="link" href={'mailto:' + r.email}>{r.email}</a></address>
              <p className="mt-4 text-[16px] text-ink-soft">{t('Paiement : ', 'Payment: ')}{r.payments.join(', ')}.</p>
              <div className="mt-8 flex flex-wrap gap-3"><Link href={href(lang, '/reserver')} className="btn btn-red">{t('Réserver une table', 'Book a table')}</Link><a className="btn btn-line" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${r.name} ${r.address} ${r.postcode} ${r.city}`)}`}>{t('Itinéraire', 'Directions')}</a></div>
            </div>
            <MapBox lat={r.lat} lng={r.lng} label={`${r.name}, ${r.address}`} lang={lang} />
          </div>
        </div>
      </Room>
    </>
  )
}
