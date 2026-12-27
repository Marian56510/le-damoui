# Dam'Oui, plateforme digitale du restaurant

Site public, réservation, Click & Collect, écran cuisine, écran salle et gestion pour le restaurant Le Dam'Oui (Saint-Pierre-Quiberon).

**État : maquette fonctionnelle non officielle.** La carte, les prix, le plan de salle et l'historique sont des données de démonstration. Voir [docs/RECHERCHE.md](docs/RECHERCHE.md) pour ce qui est vérifié et ce qui reste à confirmer.

| Adresse | Pour qui |
|---|---|
| `/` et `/en` | Clients |
| `/cuisine` | Cuisiniers |
| `/salle` | Serveurs |
| `/admin` | Responsable et administrateur |

## Lancer le projet

```bash
npm install
cp .env.example .env.local   # puis remplir DATABASE_URL et les 4 mots de passe
npm run db:migrate           # crée les tables et charge la démonstration
npm run dev
```

## Vérifier

```bash
npm run typecheck
npm run build && npm test    # exige une base PostgreSQL dont le nom finit par _test
```

## Documentation

- [Installation](docs/INSTALLATION.md) et [mise en production](docs/MISE-EN-PRODUCTION.md)
- [Guide administrateur](docs/GUIDE-ADMINISTRATEUR.md), [guide des serveurs](docs/GUIDE-SERVEURS.md), [guide des cuisiniers](docs/GUIDE-CUISINIERS.md)
- [Coûts des services externes](docs/COUTS.md)
- [Recherche](docs/RECHERCHE.md) et [direction artistique, architecture, parcours](docs/CONCEPTION.md)
