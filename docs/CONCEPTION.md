# Conception

## Direction artistique

Le site part du lieu réel : une salle claire à l'enduit de chaux, une niche de pierre rétroéclairée, du lierre qui tombe du plafond et le nom en néon rouge.

- **Entrée** : la photo plein écran se resserre au défilement jusqu'à devenir la niche éclairée.
- **Couleurs** : enduit `#ece3dc`, encre `#17221c`, lierre `#2c4735`, néon `#d92c1f`, ambre `#8f4b17`.
- **Typographies** : Young Serif pour les titres, Hanken Grotesk pour le texte, Sacramento pour le néon.
- **Bord de mer** : un dégradé de crépuscule accompagne les horaires et l'accès, sans décor marin convenu.
- Les animations s'effacent si l'appareil demande moins de mouvement.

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
