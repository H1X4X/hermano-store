# HERMANØ — Boutique en ligne

Site vitrine + boutique statique pour **HERMANØ**, marque de streetwear marocaine née à Errachidia.
Slogan : *We Move As One.*

**En ligne :** <https://h1x4x.github.io/hermano-store/>
**Admin commandes :** <https://h1x4x.github.io/hermano-store/admin/>

Aucune dépendance, aucun build : HTML, CSS et JavaScript natifs.

Le projet **Supabase** est déjà connecté : chaque commande est archivée en base et
consultable dans le tableau de bord admin. Voir [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md)
pour recréer l'intégration sur un autre projet.

---

## Lancer le site

### En local

Le plus simple, depuis la racine du projet :

```bash
node tools/serve.mjs 3000
```

Puis ouvrir <http://localhost:3000/hermano-store/index.html>.

> Le petit serveur `tools/serve.mjs` ne gère pas les index de dossier : utilisez bien
> `/hermano-store/index.html` et non `/hermano-store/`.

Vous pouvez aussi ouvrir directement `hermano-store/index.html` dans un navigateur :
tout fonctionne en `file://` (les images sont locales, le panier utilise `localStorage`).

### En production

Le site est déjà publié sur **GitHub Pages** :

- Dépôt : <https://github.com/H1X4X/hermano-store>
- URL : <https://h1x4x.github.io/hermano-store/>

Pour mettre à jour le site, il suffit de pousser sur `main` :

```bash
git add -A
git commit -m "Mise à jour de la boutique"
git push
```

GitHub Pages reconstruit automatiquement le site en une minute environ.

Le dossier reste également portable vers **Netlify**, **Vercel** ou un hébergement
classique (FTP) : tout est statique.

---

## Structure

```
hermano-store/
├── index.html              # page unique (hero, shop, lookbook, histoire, panier, fiche produit)
├── css/styles.css          # identité visuelle et responsive
├── js/config.js            # URL + clé publique Supabase, numéro WhatsApp
├── js/supabase.js          # client Supabase (commandes, connexion admin)
├── js/products.js          # catalogue : produits, variantes, tailles, guide des tailles
├── js/app.js               # panier, filtres, fiche produit, commande
├── admin/                  # tableau de bord commandes (login, stats, statuts, CSV)
├── supabase/schema.sql     # tables, policies RLS, compte admin
├── SUPABASE_SETUP.md       # guide de configuration pas à pas
└── assets/img/             # photos produits et lookbook
```

---

## Personnaliser

### Numéro WhatsApp

La commande est actuellement envoyée en **DM Instagram** (`@hermano___store`), car aucun
numéro WhatsApp n'a été fourni.

Pour activer WhatsApp, ouvrez `js/config.js` et remplacez le numéro :

```js
window.HERMANO_CONFIG = {
  ...
  whatsapp: "2126XXXXXXXX"   // format international, sans "+" ni espaces
};
```

Tant que la valeur reste `212600000000`, le site bascule automatiquement vers le DM
Instagram (la commande est copiée dans le presse-papiers pour être collée dans la
conversation).

Pensez aussi à mettre à jour le bouton « Commander en DM » de la section contact
(`index.html`) si vous préférez WhatsApp.

### Commandes & admin

Le projet Supabase est déjà configuré (région Europe West), le schéma est installé et le
compte admin est créé. Les identifiants du compte admin sont conservés dans un fichier
local non versionné (`supabase/PROJECT_CREDENTIALS.local.md`).

1. La boutique enregistre chaque commande dans Supabase **avant** d'ouvrir WhatsApp /
   Instagram. Si Supabase est indisponible, le parcours de commande continue normalement.
2. Le tableau de bord est accessible sur `/admin/` : connexion email + mot de passe,
   statistiques, recherche, filtres par statut, fiche détaillée, mise à jour du statut et
   export CSV.
3. Les inscriptions publiques Supabase sont désactivées : seul le compte admin existe.

Pour recréer l'intégration sur un autre projet Supabase, suivez
[`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) (schéma SQL, compte admin, clés publiques).

Sans configuration Supabase, le tableau de bord affiche un écran de rappel et la boutique
reste 100 % fonctionnelle via WhatsApp / Instagram.

### Produits, prix, tailles

Tout le catalogue est dans `js/products.js` :

- `PRODUCTS` : un objet par ensemble (nom, couleur, prix, badge, description,
  variantes, tailles, images).
- `SIZE_GUIDE` : tableau du guide des tailles affiché dans la fiche produit.

Les images référencées doivent se trouver dans `assets/img/`.

### Couleurs et typographies

Les variables sont en haut de `css/styles.css` (`:root`) : sable, encre, oxblood, crème,
ainsi que les polices Archivo (titres) et Bodoni Moda (italiques éditoriales).

---

## Fonctionnalités

- Panier persistant (`localStorage`) avec quantités, sous-total et seuil de
  livraison offerte (900 DH).
- Fiche produit : galerie, choix du format (ensemble / hoodie / jogger), tailles S–XXL,
  quantité, guide des tailles, composition.
- Filtres de collection (tout, nouveautés, best-sellers, éditions limitées).
- Lookbook horizontal avec navigation clavier et flèches.
- Commande : récapitulatif formaté → WhatsApp ou DM Instagram, et enregistrement dans
  Supabase (si configuré).
- Admin : connexion sécurisée, statistiques, recherche, filtres, fiche commande, statuts,
  export CSV, rafraîchissement automatique.
- Responsive, menu mobile plein écran, animations au scroll, respect de
  `prefers-reduced-motion`.

---

## À faire avant la mise en ligne

- [ ] Renseigner le vrai numéro WhatsApp (ou assumer le parcours 100 % Instagram DM).
- [x] Configurer Supabase et créer le compte admin (voir `SUPABASE_SETUP.md`).
- [ ] Vérifier les prix, compositions et stocks dans `js/products.js`.
- [ ] Remplacer les photos si de nouveaux coloris sortent (mêmes noms de fichiers ou
      mettre à jour `PRODUCTS`).
- [ ] Ajouter un nom de domaine et les balises Open Graph définitives.
- [ ] (Optionnel) Brancher un vrai moyen de paiement si le volume dépasse la gestion
      manuelle des commandes.
