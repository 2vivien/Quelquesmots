# Feature Reader

Gère l'expérience de lecture d'un texte (`/mots/[id]`) : bandeau image, typographie serif, métriques et textes similaires.

## API publique (`index.ts`)
- `ReaderHero`, `ReaderHeader`, `ReaderBody`, `RelatedPosts`, `ViewTrackerMount` (≤ 50 lignes)
- `EditPostButton` : lien « Modifier ce texte » vers `/studio/{id}`, visible uniquement pour l'auteur

## Dépendances
- `features/authors`, `features/feed`, `features/interactions`, `features/posts`
