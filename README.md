# ATLAS 360 Digital Store

Première tranche de la boutique, construite avec Next.js, React et TypeScript.

## Démarrer en local

```bash
npm install
npm run dev
```

Ouvrir ensuite `http://localhost:3001`.

## Inclus

- Tableau de bord de démonstration accessible sur `/dashboard` (et `/home`), avec indicateurs, graphiques et commandes.
- Boutique conservée sur `/` et liste des commandes de démonstration sur `/dashboard/orders`.
- Identité visuelle Atlas Retail 360 intégrée à partir du logo fourni.
- Vitrine responsive dans la charte vert forêt, sauge et crème d’Atlas Retail 360.
- Six familles sportives et catalogue de démonstration avec fiches détaillées.
- Recherche et filtres combinables par famille, public, marque, catégorie, prix et stock.
- Favoris et panier conservés dans le navigateur.
- Route Next.js `GET /api/products` pour les données du catalogue.

Le catalogue est actuellement défini dans `lib/catalog.ts`. Il n'y a pas encore de base de données, d'authentification, de gestion de commandes ni de prestataire de paiement connecté. Le checkout reste volontairement désactivé jusqu'à leur configuration.
