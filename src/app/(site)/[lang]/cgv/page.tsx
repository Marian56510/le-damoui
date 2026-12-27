import { getSettings } from '@/lib/settings'
import { tr } from '@/lib/i18n'
import { euro, type Lang } from '@/lib/types'
import { Legal } from '@/components/legal'
export const metadata = { title: 'Conditions générales de vente' }
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang, t = tr(lang), { restaurant: r, collect: c } = await getSettings()
  return <Legal title={t('Conditions de vente', 'Terms of sale')} note={t('Modèle à faire relire par un professionnel du droit avant l’ouverture de la vente en ligne.', 'Template to be reviewed by a legal professional before online sales open.')} blocks={[
    [t('Objet', 'Scope'), [t(`Ces conditions s’appliquent aux commandes à emporter passées sur ce site auprès de ${r.legal_name}, ${r.address}, ${r.postcode} ${r.city}.`, `These terms apply to takeaway orders placed on this site with ${r.legal_name}, ${r.address}, ${r.postcode} ${r.city}.`)]],
    [t('Prix et paiement', 'Prices and payment'), [t(`Les prix sont en euros, toutes taxes comprises. Minimum de commande : ${euro(c.minOrderCents)}. Le règlement se fait en ligne par carte (Stripe) lorsque cette option est proposée, ou sur place au retrait.`, `Prices are in euros, all taxes included. Minimum order: ${euro(c.minOrderCents, 'en')}. Payment is made online by card (Stripe) when available, or on site at pick-up.`)]],
    [t('Retrait', 'Pick-up'), [t('La commande est à retirer au restaurant à l’heure choisie. En forte affluence, l’heure peut être décalée : la page de suivi fait foi.', 'Orders are collected at the restaurant at the chosen time. At busy times it may shift: the tracking page shows the current status.')]],
    [t('Annulation et droit de rétractation', 'Cancellation and withdrawal'), [t('Les plats préparés sont des denrées périssables : le droit de rétractation de 14 jours ne s’applique pas (article L221-28 du Code de la consommation). Appelez-nous au plus vite pour annuler ; une commande non commencée est annulée et remboursée.', 'Prepared dishes are perishable goods: the 14-day right of withdrawal does not apply (article L221-28 of the French Consumer Code). Call us quickly to cancel; an order not yet started is cancelled and refunded.')]],
    [t('Allergènes', 'Allergens'), [t('Les allergènes déclarés figurent sur chaque plat. La cuisine manipule l’ensemble des allergènes : l’absence de traces ne peut être garantie.', 'Declared allergens are shown on each dish. The kitchen handles all allergens: absence of traces cannot be guaranteed.')]],
    [t('Réclamations', 'Complaints'), [`${r.phone}, ${r.email}. ${t('Vous pouvez aussi saisir gratuitement le médiateur de la consommation indiqué dans les mentions légales.', 'You may also refer free of charge to the consumer mediator listed in the legal notice.')}`]],
  ]} />
}
