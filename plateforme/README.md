# Plateforme STD35

Landing page de STD35 (puis paiement Stripe et espace client). Next.js 16, TypeScript, Tailwind CSS 4, shadcn/ui.

## Lancer en local

```bash
npm install
npm run dev -- -p 3035
```

Puis ouvrir http://localhost:3035.

## Où modifier quoi

| Quoi | Où |
| --- | --- |
| Tous les textes et liens du hero | `src/config/site.ts` |
| Lien de prise de rendez-vous (Cal.com…) : les 3 boutons y mènent | `site.links.booking` dans `src/config/site.ts` |
| Lien Instagram (masqué si vide) | `site.links.instagram` |
| Identité, SIRET, hébergeur (mentions légales) | `src/config/legal.ts` |
| Couleurs | bloc `@theme` en haut de `src/app/globals.css` |
| La page d'accueil (carte blanche : nav + hero) | `src/app/page.tsx`, `src/components/landing/hero.tsx` |

## À savoir

- Next 16 avec `cacheComponents` activé : pas de `new Date()` ou de valeur aléatoire directement dans un composant serveur, sinon la page ne se prérend plus (voir `CurrentYear` dans `footer.tsx`).
- Dans `globals.css`, une classe CSS classique (`.ma-classe { … }`) est retirée du CSS final : écrire `@utility ma-classe { … }` à la place (voir `hero-glow`, `shine-border`).
- Le site est en sombre (`dark` sur `<html>`), sauf la carte du hero qui porte la classe `light` : dedans, les variables shadcn repassent en clair et les classes `dark:` ne s'appliquent plus.
- Polices : Inter partout, Instrument Serif pour le grand titre du hero (classe `font-display`), chargées dans `src/app/layout.tsx`.
- Les traînées colorées couvrent tout le site : le canvas est monté une seule fois dans `src/app/layout.tsx`.
- Effet de traînées, machine à écrire et bordure brillante du hero : `src/components/ui/hero-designali.tsx`. L'effet se coupe tout seul si le visiteur a demandé à réduire les animations.
- Mentions légales : remplir `src/config/legal.ts` (les champs vides s'affichent « À compléter » sur la page).
- `npm run build` doit passer sans erreur avant toute mise en ligne.
