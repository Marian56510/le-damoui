import { getSettings } from '@/lib/settings'
import { tr } from '@/lib/i18n'
import type { Lang } from '@/lib/types'
import { Legal } from '@/components/legal'
export const metadata = { title: 'Politique de confidentialité' }
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const t = tr((await params).lang as Lang), { restaurant: r, privacy } = await getSettings()
  return <Legal title={t('Confidentialité', 'Privacy')} blocks={[
    [t('Ce que nous collectons', 'What we collect'), [t('Pour une réservation ou une commande : nom, téléphone, e-mail, demandes particulières et, si vous le souhaitez, vos allergies. Cette dernière information est facultative et sert uniquement à préparer votre repas.', 'For a booking or an order: name, phone, e-mail, special requests and, if you wish, your allergies. The latter is optional and only used to prepare your meal.')]],
    [t('Pourquoi', 'Why'), [t('Gérer votre réservation ou votre commande (exécution du contrat), tenir la comptabilité (obligation légale), vous envoyer des offres si vous l’avez accepté (consentement, retirable à tout moment).', 'To manage your booking or order (contract), keep accounts (legal obligation) and send you offers if you agreed (consent, which can be withdrawn at any time).')]],
    [t('Combien de temps', 'How long'), [t(`Vos coordonnées sont effacées ou rendues anonymes automatiquement après ${privacy.retentionMonths} mois.`, `Your details are automatically deleted or anonymised after ${privacy.retentionMonths} months.`)]],
    [t('Qui y a accès', 'Who has access'), [t('L’équipe du restaurant et ses prestataires techniques : Vercel (hébergement), Supabase (base de données, Paris), Stripe (paiement), Resend (e-mails) et Twilio (SMS) lorsqu’ils sont activés. Aucune donnée n’est vendue. Vos numéros de carte ne passent jamais par ce site.', 'The restaurant team and its technical providers: Vercel (hosting), Supabase (database, Paris), Stripe (payment), Resend (e-mail) and Twilio (SMS) when enabled. No data is sold. Card numbers never pass through this site.')]],
    ['Cookies', [t('Le site n’utilise ni publicité ni mesure d’audience tierce. Votre navigateur garde votre panier et vos numéros de commande. L’espace équipe utilise un cookie de connexion strictement nécessaire. La carte charge ses images depuis OpenStreetMap.', 'The site uses no advertising or third-party analytics. Your browser stores your basket and order numbers. The staff area uses a strictly necessary login cookie. The map loads its images from OpenStreetMap.')]],
    [t('Vos droits', 'Your rights'), [t(`Accès, rectification, effacement, opposition : écrivez à ${r.email} ou appelez le ${r.phone}. Vous pouvez aussi saisir la CNIL (cnil.fr).`, `Access, rectification, erasure, objection: write to ${r.email} or call ${r.phone}. You may also contact the CNIL (cnil.fr).`)]],
  ]} />
}
