# Installation

Il faut Node.js 22 ou plus et une base PostgreSQL 15 ou plus (locale ou Supabase).

1. `npm install`
2. Copier `.env.example` vers `.env.local`. Remplir `DATABASE_URL` et les quatre mots de passe `SEED_…`.
3. `npm run db:migrate` crée les tables. Si la base est vide, il ajoute les données de démonstration et les quatre comptes.
4. `npm run dev`, puis ouvrir http://localhost:3000

## Comptes créés

| Identifiant | Rôle | Écran |
|---|---|---|
| `admin@demo.damoui` | Administrateur | `/admin` |
| `responsable@demo.damoui` | Responsable | `/admin` |
| `salle@demo.damoui` | Serveur | `/salle` |
| `cuisine@demo.damoui` | Cuisine | `/cuisine` |

Leurs mots de passe sont ceux des variables `SEED_…`. Ces variables ne servent qu'au premier lancement ; ensuite, les mots de passe se changent dans Équipe.

## Tests

Les tests vident leur base à chaque lancement. Ils refusent toute base dont le nom ne finit pas par `_test`.

```bash
createdb damoui_test
psql damoui_test -c "create extension btree_gist"
npm run build
TEST_DATABASE_URL=postgres://utilisateur:motdepasse@localhost:5432/damoui_test npm test
```

## Installer les écrans sur les tablettes

Ouvrir `/cuisine`, `/salle` ou `/admin`, se connecter, puis :

- **iPad** : Partager, « Sur l'écran d'accueil ».
- **Android, ordinateur** : menu du navigateur, « Installer l'application ».
