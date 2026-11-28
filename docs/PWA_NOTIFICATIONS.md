# PWA & notifications — Quelques mots

## Ce qui est en place

- **Installation** : `app/manifest.ts` (`/manifest.webmanifest`) + icônes générées dans `public/icons/`
  à partir de la vraie plume « Quelques mots » seule, sur fond blanc à bords arrondis
  (aucun texte dans l'icône).
  `icon-*.png` pour PC/Android/iOS/tablettes, `maskable-*.png` pour les lanceurs Android,
  `apple-touch-icon.png` et splash iOS.
- **Hors-ligne** : `public/sw.js` (cache du shell, jamais de `/api/*`), page `/offline`.
  Le service worker est enregistré en production par `components/pwa/ServiceWorkerRegistrar.tsx`.
- **Badge de l'icône** : `1 → 99` synchronisé avec les notifications non lues via
  `navigator.setAppBadge()` (Chrome/Edge/Android). Les navigateurs qui ne le supportent pas
  gardent la pastille de la cloche dans l'interface.
- **Popup d'acceptation** : `components/pwa/PushPermissionPrompt.tsx`, proposée une fois aux
  lecteurs connectés, mémorisée 7 jours si l'utilisateur choisit « Plus tard ».
  Activation/désactivation et test dans `/parametres`.
- **Événements envoyés** :
  - publication d'un texte → tous les lecteurs reçoivent le titre et un lien de lecture ;
  - notification de lecture non lue à **24 h** puis à **3 jours** ;
  - chaque jour, « c'est le moment d'écrire » si aucun texte n'a été publié dans la journée ;
  - après **3 jours** sans publication, « vous n'écrivez plus depuis un moment ».

## Configuration requise

Les clés VAPID sont dans `.env.local` (fichier ignoré par Git, jamais modifié par le code) :

```bash
NEXT_PUBLIC_VAPID_PUBLIC_KEY="…"
VAPID_PRIVATE_KEY="…"
VAPID_SUBJECT="https://quelquesmots-2viviens-projects.vercel.app"
```

`VAPID_SUBJECT` n'est **pas** une adresse mail personnelle : c'est simplement une URI de
contact (une URL `https://` suffit) que les services push (Apple/Google) utilisent pour
identifier l'expéditeur et pouvoir le contacter en cas d'abus. Elle n'est pas utilisée pour
se connecter et aucun mail n'est envoyé à cette adresse. L'URL de l'app Vercel convient
parfaitement ; `mailto:…` reste possible si tu as une boîte publique.

Pour régénérer une paire : `npx web-push generate-vapid-keys --json`.
**Important** : reporter ces trois variables dans l'environnement Vercel (Production +
Preview), sinon les navigateurs ne pourront pas s'abonner en ligne.

`CRON_SECRET` doit être renseigné (déjà utilisé par `/api/cron/neon-warm`) : le workflow
`.github/workflows/notifications-reminders.yml` appelle `/api/cron/notifications` toutes les
heures avec `Authorization: Bearer $CRON_SECRET`. Le secret GitHub doit avoir la même valeur.

## Limites connues

- iOS : Web Push ne fonctionne que sur **iOS 16.4+** et lorsque le site est **ajouté à l'écran
  d'accueil**. Safari n'expose pas `setAppBadge()` ; le badge est alors fourni dans la charge
  utile push (`badge`) lorsqu'il est pris en charge par la version du système.
- Android : le badge du lanceur dépend du lanceur système et de Chrome ; l'API web
  `setAppBadge()` est utilisée quand elle est disponible.
- Les relances ne sont envoyées qu'aux lecteurs ayant un abonnement push actif : pas de spam
  pour les simples visiteurs. Les notifications enregistrées dans l'app restent visibles à
  tous dans la page `/notifications`.
- La migration `0004_push_notifications.sql` ajoute les types de notifications, la table
  `push_subscriptions` et les horodatages de relance. Elle doit être appliquée avant mise en
  production (`bun run db:migrate`).

## Vérification locale

```bash
bun run typecheck && bun run lint && bun run check && bun run build
node scripts/generate-pwa-icons.mjs   # régénère les icônes si le logo change
```
