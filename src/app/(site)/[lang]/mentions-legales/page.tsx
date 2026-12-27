import { getSettings } from '@/lib/settings'
import { tr } from '@/lib/i18n'
import type { Lang } from '@/lib/types'
import { Legal } from '@/components/legal'
export const metadata = { title: 'Mentions légales' }
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const t = tr((await params).lang as Lang), { restaurant: r, demo } = await getSettings()
  return <Legal title={t('Mentions légales', 'Legal notice')} note={demo.enabled ? t('Ce site est une maquette de démonstration réalisée sans mandat du restaurant. Les mentions ci-dessous préparent la version officielle et doivent être relues par l’exploitant.', 'This site is a demo built without the restaurant’s mandate. The notice below prepares the official version and must be reviewed by the operator.') : undefined} blocks={[
    [t('Éditeur', 'Publisher'), [`${r.legal_name}, SIREN ${r.siren}, ${r.address}, ${r.postcode} ${r.city}. ${r.phone}, ${r.email}.`, t('Directeur de la publication : Ferdinand Bakha (à confirmer). Forme juridique, capital, RCS et numéro de TVA : à compléter par l’exploitant.', 'Publication director: Ferdinand Bakha (to be confirmed). Legal form, capital and VAT number to be completed by the operator.')]],
    [t('Hébergement', 'Hosting'), [t('Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis. Base de données : Supabase, région Union européenne (Paris).', 'Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, USA. Database: Supabase, European Union region (Paris).')]],
    [t('Photographies', 'Photographs'), [t('Photos d’illustration : Unsplash, licence Unsplash. Elles ne représentent pas les plats du restaurant. Fond de carte : contributeurs OpenStreetMap.', 'Illustration photos: Unsplash, Unsplash licence. They do not show the restaurant’s dishes. Map data: OpenStreetMap contributors.')]],
    [t('Médiation', 'Mediation'), [t('Coordonnées du médiateur de la consommation : à compléter par l’exploitant avant l’ouverture de la vente en ligne.', 'Consumer mediator details: to be completed by the operator before online sales open.')]],
  ]} />
}
