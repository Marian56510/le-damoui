import '../../globals.css'
import 'leaflet/dist/leaflet.css'
import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getSettings } from '@/lib/settings'
import { DAYS, href, isLang, tr } from '@/lib/i18n'
import { siteUrl } from '@/lib/http'
import { DemoBar, Header, MobileBar } from '@/components/site-chrome'
import { Sign } from '@/components/sign'
import { Newsletter } from '@/components/newsletter'

export const revalidate = 300
export const generateStaticParams = () => [{ lang: 'fr' }, { lang: 'en' }]
export const viewport: Viewport = { themeColor: '#24160d', viewportFit: 'cover' }
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params, s = await getSettings(), en = lang === 'en', c = s.content
  const title = en ? c.seo_title_en : c.seo_title_fr, description = en ? c.seo_desc_en : c.seo_desc_fr
  return {
    metadataBase: new URL(siteUrl()), title: { default: title, template: `%s | ${s.restaurant.name}` }, description,
    openGraph: { type: 'website', locale: en ? 'en_GB' : 'fr_FR', siteName: s.restaurant.name, title, description, images: [{ url: '/photos/salle-partage.jpg', width: 1200, height: 630 }] }, twitter: { card: 'summary_large_image' },
    robots: s.demo.enabled ? { index: false, follow: false } : undefined, icons: { icon: '/icons/icon.svg', apple: '/icons/site-192.png' }, formatDetection: { telephone: false },
  }
}
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const s = await getSettings(), t = tr(lang), r = s.restaurant
  const codes = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((_, i) => DAYS.en[i])
  const ld = {
    '@context': 'https://schema.org', '@type': 'Restaurant', '@id': siteUrl() + '/#restaurant', name: r.name, url: siteUrl(), image: siteUrl() + '/photos/salle-partage.jpg', telephone: '+33' + r.phone.replace(/\s/g, '').slice(1), email: r.email, priceRange: '€€', servesCuisine: ['Cuisine française', 'Burgers'],
    address: { '@type': 'PostalAddress', streetAddress: r.address, postalCode: r.postcode, addressLocality: r.city, addressRegion: 'Bretagne', addressCountry: 'FR' }, geo: { '@type': 'GeoCoordinates', latitude: r.lat, longitude: r.lng },
    openingHoursSpecification: Object.entries(s.hours.weekly).flatMap(([d, sv]) => sv.map(x => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: codes[Number(d)], opens: x.open, closes: x.close }))),
    acceptsReservations: siteUrl() + '/reserver', hasMenu: siteUrl() + '/carte', sameAs: [r.instagram, r.facebook, r.google].filter(Boolean),
    potentialAction: [{ '@type': 'ReserveAction', target: siteUrl() + '/reserver' }, { '@type': 'OrderAction', target: siteUrl() + '/commander' }],
  }
  const legal: [string, string][] = [['/mentions-legales', t('Mentions légales', 'Legal notice')], ['/cgv', t('Conditions de vente', 'Terms of sale')], ['/confidentialite', t('Confidentialité', 'Privacy')]]
  return (
    <html lang={lang} data-scroll-behavior="smooth">
      <body className="bg-plaster">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-white">{t('Aller au contenu', 'Skip to content')}</a>
        {s.demo.enabled && <DemoBar lang={lang} />}
        <Header lang={lang} />
        <main id="contenu">{children}</main>
        <footer className="no-print relative isolate overflow-hidden bg-walnut pt-24 pb-32 text-linen before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(640px_420px_at_18%_0,rgb(255_170_90/.22),transparent_70%)] md:pb-14">
          <div className="wrap grid gap-12 md:grid-cols-[1.2fr_1fr_1fr]">
            <div><Sign lit className="w-[230px]" /><p className="sr-only">Dam’Oui</p><p className="mt-5 text-linen/80">{r.address}<br />{r.postcode} {r.city}</p></div>
            <ul className="space-y-3">{([['/carte', t('La carte', 'Menu')], ['/reserver', t('Réserver une table', 'Book a table')], ['/commander', t('Commander à emporter', 'Order takeaway')], ['/groupes', t('Groupes et privatisation', 'Groups and private hire')]] as [string, string][]).map(([h, l]) => <li key={h}><Link className="underline-offset-4 hover:underline" href={href(lang, h)}>{l}</Link></li>)}
              {r.instagram && <li><a className="underline-offset-4 hover:underline" href={r.instagram} rel="noopener noreferrer" target="_blank">Instagram</a></li>}{r.facebook && <li><a className="underline-offset-4 hover:underline" href={r.facebook} rel="noopener noreferrer" target="_blank">Facebook</a></li>}</ul>
            {s.features.newsletter && <Newsletter lang={lang} />}
          </div>
          <div className="wrap mt-16 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-linen/75">{legal.map(([h, l]) => <Link key={h} className="underline-offset-4 hover:underline" href={href(lang, h)}>{l}</Link>)}<Link className="underline-offset-4 hover:underline" href="/connexion" prefetch={false}>{t('Espace équipe', 'Staff')}</Link></div>
        </footer>
        <MobileBar lang={lang} phone={r.phone} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      </body>
    </html>
  )
}
