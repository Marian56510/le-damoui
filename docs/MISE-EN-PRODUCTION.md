# Mise en production

Le projet se déploie sur Vercel. Chaque déploiement applique d'abord les nouvelles migrations de la base, puis construit le site.

## Déployer

Le dépôt GitHub est relié au projet Vercel `le-damoui` : chaque envoi sur la branche `main` met le site à jour. Aucune autre action n'est nécessaire.

## Brancher les services

Dans Vercel, projet, Settings, Environment Variables. Redéployer après chaque ajout.

1. **Stripe** : `STRIPE_SECRET_KEY`. Créer ensuite un webhook vers `https://VOTRE-DOMAINE/api/stripe/webhook` pour les événements `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired` et `charge.refunded`, et copier son secret dans `STRIPE_WEBHOOK_SECRET`. Commencer avec les clés de test.
2. **Resend** : vérifier le domaine d'envoi, puis remplir les variables e-mail de `.env.example`.
3. **Twilio** (facultatif) : variables SMS de `.env.example`, puis activer SMS dans Paramètres.
4. **Domaine** : l'ajouter dans Vercel et mettre à jour `NEXT_PUBLIC_SITE_URL`.

## Avant l'ouverture officielle

- [ ] Accord du restaurateur et informations de [RECHERCHE.md](RECHERCHE.md) confirmées
- [ ] Vraie carte, prix, allergènes et origines saisis
- [ ] Vraies photos, avec accord écrit de l'auteur
- [ ] Vrai logo
- [ ] Plan de salle, capacités et durées réglés
- [ ] Horaires cochés « vérifiés », fermeture d'hiver ajoutée
- [ ] Données de démonstration effacées (Paramètres)
- [ ] Les quatre comptes de démonstration remplacés par des comptes nominatifs (Équipe)
- [ ] Mentions légales, CGV et confidentialité relues par un professionnel du droit
- [ ] Une commande payée, remboursée, et une réservation complète testées
- [ ] Mode démonstration désactivé (Paramètres) : le bandeau disparaît et Google peut indexer le site

## Google

Une fois le mode démonstration désactivé, déclarer le site dans Google Search Console avec `/sitemap.xml`. Dans la fiche Google Business Profile, mettre le site, `/reserver` comme lien de réservation, `/commander` comme lien de commande et `/carte` comme menu, avec les mêmes nom, adresse, téléphone et horaires que sur le site.

## Sauvegardes

L'offre gratuite de Supabase n'inclut pas de sauvegarde téléchargeable automatique. Avant l'ouverture, passer à l'offre payante (sauvegarde quotidienne) ou programmer un `pg_dump` vers un stockage séparé. Tester une restauration une fois.
