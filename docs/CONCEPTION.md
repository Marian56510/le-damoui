# Conception

## Direction artistique

Le site part du lieu réel : suspension en fibres tressées, lierre qui tombe du plafond, niche de pierre rétroéclairée, miroir en laiton, bois clair et fleurs séchées.

- **Décor** : une salle recréée en 3D (Blender), avec notre propre composition. Elle est inspirée du restaurant et n'en est pas une photo. Ses sources sont dans `docs/decor/`, les calques dans `public/scene/`.
- **Entrée** : la salle est au crépuscule, l'enseigne se trace, les lampes s'allument, puis le défilement avance vers la niche.
- **Une visite de la salle** : chaque section est un endroit du même lieu (`src/components/room.tsx`). Les spécialités sont dans la niche de pierre, l'ardoise est une carte qui s'ouvre sur la table, le lieu se découvre sous la suspension, la galerie longe la banquette, les avis se lisent dans le miroir en laiton, les infos donnent sur la terrasse au couchant, et le pied de page éteint les lampes.
- **Pages intérieures** (`src/components/page-head.tsx`) : on entre par un endroit de la salle, puis le contenu est posé sur la table comme une feuille de papier épais.
- **Couleurs** : enduit `#f0e4d7`, noyer `#24160d`, laiton `#cf9a58` pour les actions, rouge `#ff5a3d` réservé à l'enseigne.
- **Typographies** : Marcellus pour les titres, Hanken Grotesk pour le texte.
- **Enseigne** : retracée au trait d'après le néon de la salle (`src/components/sign.tsx`).
- Les animations se réduisent si l'appareil demande moins de mouvement.
- Choisir une autre « Photo plein écran » dans Contenus du site remplace le décor 3D par cette photo.

Les écrans professionnels suivent une autre logique : police unique, gros boutons, aucune décoration.

## Parcours

- **Réserver** : nombre, jour, heure, coordonnées, confirmation avec lien pour modifier ou annuler.
- **Commander** : plats et choix, panier et suggestions, heure, coordonnées et paiement, suivi.
- **Cuisine** : accepter, préparer, prête. Trois touches.
- **Salle** : arrivée, installation, table occupée, à nettoyer, libre.

## Architecture

Next.js (App Router) et TypeScript sur Vercel, PostgreSQL chez Supabase.

- **Accès aux données** : uniquement depuis le serveur. La sécurité par ligne est active sur toutes les tables, sans aucune règle d'ouverture : les clés publiques Supabase ne lisent rien.
- **Double réservation** : interdite par une contrainte de la base (`no_double_booking`), pas seulement par le code.
- **Double commande** : chaque envoi porte une clé unique ; un second envoi rend la même commande.
- **Temps réel** : la base signale chaque changement par Supabase Realtime. Une vérification toutes les 4 à 15 secondes prend le relais si la connexion temps réel tombe.
- **Coupure réseau** : les écrans affichent leur état de synchronisation. Les changements de statut sont mis en file puis renvoyés sans doublon.
- **Paiement** : une commande en ligne n'est validée que par un webhook Stripe signé.
- **Accès** : mots de passe hachés (scrypt), sessions en cookie protégé, quatre rôles vérifiés côté serveur, tentatives limitées.
- **Journal** : les actions sensibles sont enregistrées avec leur auteur.

## Logiciel de caisse

La plateforme **n'est pas un logiciel de caisse certifié**. Les ventes à encaisser sur place doivent être saisies dans la caisse du restaurant. Les totaux de caisse s'importent en CSV et restent séparés des chiffres du site. Un connecteur pourra remplir la même table `external_sales`.

## Emplacements

| Dossier | Contenu |
|---|---|
| `src/app/(site)` | Pages publiques |
| `src/app/(pro)`, `src/pro` | Cuisine, salle, gestion |
| `src/app/api` | API |
| `src/lib` | Règles métier (réservation, commandes, droits, statistiques) |
| `db/migrations`, `scripts` | Base et données de démonstration |
| `tests` | Tests des parcours essentiels |
