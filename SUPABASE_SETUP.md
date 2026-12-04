# HERMANØ — Commandes & tableau de bord (Supabase)

La boutique est statique (GitHub Pages), donc elle ne peut pas stocker les commandes
elle-même. **Supabase** fournit la base Postgres et la connexion admin, gratuitement.

Une fois branché :

- chaque commande envoyée depuis la boutique est enregistrée dans la table `orders` ;
- le client continue vers WhatsApp (ou le DM Instagram) comme avant ;
- le tableau de bord **`/admin/`** permet de voir, filtrer, traiter et exporter les commandes.

> Le site fonctionne sans Supabase : les commandes passent simplement par WhatsApp /
> Instagram et ne sont pas archivées.

---

## 1. Créer le projet Supabase

1. Va sur <https://supabase.com> et crée un compte (gratuit).
2. **New project** :
   - nom : `hermano-store` ;
   - mot de passe de la base : choisis-en un fort et garde-le ;
   - région : **Europe West (Paris / Frankfurt)** — la plus proche du Maroc.
3. Attends une minute que le projet soit prêt.

---

## 2. Créer les tables et les règles de sécurité

1. Dans le menu de gauche : **SQL Editor** → **New query**.
2. Ouvre le fichier [`supabase/schema.sql`](supabase/schema.sql), copie tout son contenu.
3. Colle-le dans l'éditeur et clique **Run**.

Le script crée :

| Élément | Rôle |
| --- | --- |
| `public.orders` | Les commandes (client, articles, total, statut). |
| `public.admins` | La liste blanche des comptes autorisés à lire les commandes. |
| `public.is_admin()` | Vérifie que l'utilisateur connecté est bien admin. |
| Policies RLS | La boutique peut **seulement créer** une commande ; seul un admin connecté peut les lire et les modifier. |

> Le script peut être relancé sans risque : il met à jour les policies existantes.

---

## 3. Créer le compte admin

1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Renseigne ton email et un mot de passe solide.
3. Coche **Auto Confirm User** (sinon l'email de confirmation est nécessaire).
4. Retourne dans **SQL Editor** et exécute (en remplaçant l'email) :

```sql
insert into public.admins (user_id, email)
select id, email
from auth.users
where email = 'ton-email@exemple.com'
on conflict (user_id) do nothing;
```

Vérifie que la ligne est bien créée :

```sql
select * from public.admins;
```

### Bloquer les inscriptions publiques

Toujours dans **Authentication** → **Providers** → **Email** (ou
**Sign In / Providers** selon la version du dashboard), désactive
**« Allow new users to sign up »** / **« Enable sign-ups »**.

Ainsi, personne ne peut créer un compte, même si l'URL `/admin/` est publique.
La connexion email + mot de passe continue de fonctionner pour ton compte.

---

## 4. Récupérer l'URL et la clé publique

Dans **Project Settings** → **API Keys** (ou **Connect** en haut du dashboard) :

- **Project URL** : `https://xxxxxxxxxxxx.supabase.co`
- **Publishable key** : `sb_publishable_...` (recommandé)
  - ou, onglet **Legacy API keys**, la clé **`anon` public** (JWT `eyJ...`).

Les deux fonctionnent avec ce projet. **N'utilise jamais** la clé
`service_role` / `sb_secret_...` : elle contourne toutes les règles de sécurité et
ne doit jamais être dans un navigateur.

Ouvre [`js/config.js`](js/config.js) et remplis :

```js
window.HERMANO_CONFIG = {
  supabaseUrl: "https://xxxxxxxxxxxx.supabase.co",
  supabaseAnonKey: "sb_publishable_...",

  whatsapp: "212600000000"
};
```

---

## 5. Publier

```bash
git add js/config.js
git commit -m "Connecte Supabase"
git push
```

GitHub Pages republie le site en une minute environ.

- Boutique : <https://h1x4x.github.io/hermano-store/>
- Admin : <https://h1x4x.github.io/hermano-store/admin/>

Connecte-toi avec l'email et le mot de passe créés à l'étape 3.

---

## Utilisation quotidienne

- Les nouvelles commandes arrivent avec le statut **Nouvelle**.
- Clique sur **Voir** pour ouvrir la fiche : articles, tailles, adresse, note client,
  bouton **WhatsApp** et bouton **Appeler**.
- Change le statut : **Confirmée → Expédiée → Livrée** (ou **Annulée**).
- Le bouton **Exporter CSV** télécharge la liste filtrée (compatible Excel :
  séparateur `;`, accents conservés).
- Le tableau de bord se rafraîchit tout seul toutes les 30 secondes ; le bouton
  **Actualiser** force la mise à jour.

### Statuts

| Statut | Signification |
| --- | --- |
| Nouvelle | Demande reçue, à rappeler / confirmer. |
| Confirmée | Commande validée avec le client, à préparer. |
| Expédiée | Colis remis au livreur. |
| Livrée | Commande terminée — comptée dans le CA livré. |
| Annulée | Commande abandonnée. |

---

## Sécurité

- La clé publique ne donne accès qu'à ce que les policies RLS autorisent.
- Un visiteur peut **créer** une commande, mais ne peut ni les lire, ni les modifier.
- Seuls les comptes présents dans `public.admins` peuvent lire / mettre à jour.
- Les inscriptions publiques sont désactivées : impossible de créer un compte admin
  depuis le site.
- La clé `service_role` n'est utilisée nulle part dans le projet.

Si tu penses qu'une clé a fuité : **Settings → API Keys → Rotate**, puis remplace la
valeur dans `js/config.js` et republie.

---

## Dépannage

**Le site affiche l'écran « Connecte Supabase »**
→ `supabaseUrl` ou `supabaseAnonKey` est vide / incorrect dans `js/config.js`.
L'URL doit ressembler à `https://xxxx.supabase.co` (sans slash final ni `/rest/v1`).

**« Email ou mot de passe incorrect »**
→ Vérifie le compte dans **Authentication → Users**. S'il n'est pas confirmé,
recrée-le avec **Auto Confirm User**, ou confirme-le manuellement.

**La connexion marche mais la liste est vide / erreur 403**
→ Le compte n'est pas dans `public.admins`. Exécute la requête `insert into public.admins...`
de l'étape 3.

**Les commandes n'apparaissent pas**
→ Ouvre la console du navigateur sur la boutique : une erreur Supabase y sera visible.
Vérifie que `schema.sql` a bien été exécuté et que la policy d'insertion existe :

```sql
select policyname, cmd, roles from pg_policies where tablename = 'orders';
```

**« new row violates check constraint »**
→ Le schéma n'est pas à jour : relance `supabase/schema.sql`.

**Le tableau de bord se déconnecte sans arrêt**
→ La session dure une heure ; elle se renouvelle automatiquement. Si le problème
persiste, vide le stockage local du site et reconnecte-toi.

---

## Limites du plan gratuit

Largement suffisant pour démarrer : base de 500 Mo (des dizaines de milliers de
commandes), authentification incluse, aucun coût tant que le projet reste actif.
Pense à te connecter de temps en temps au dashboard Supabase : un projet gratuit
inactif très longtemps peut être mis en pause (réactivable en un clic).
