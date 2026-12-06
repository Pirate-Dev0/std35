# Architecture Cloudflare — Espace Client STD35

L'espace client (`/dashboard`) fonctionne dès maintenant en local (état persistant dans le navigateur) et est conçu pour se brancher sur **Cloudflare Workers + D1 + R2** sans réécrire l'interface.

## Ressources Cloudflare à créer

```bash
# 1. Base de données D1
wrangler d1 create std35-db
wrangler d1 execute std35-db --file=./cloudflare/schema.sql

# 2. Bucket R2 pour les photos clients, logos et menus PDF
wrangler r2 bucket create std35-media
```

## Bindings à ajouter dans `wrangler.jsonc` (une fois la LP stabilisée)

```jsonc
{
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "std35-db",
      "database_id": "<VOTRE_DATABASE_ID>"
    }
  ],
  "r2_buckets": [
    {
      "binding": "MEDIA",
      "bucket_name": "std35-media"
    }
  ]
}
```

## Routes API attendues par `src/lib/dashboard/api.ts`

Définir `NEXT_PUBLIC_DASHBOARD_API_URL` (ex. `https://api.std35.com` ou `/api` sur le même Worker) pour basculer automatiquement du mode démo local vers le Worker Cloudflare :

| Méthode | Route | Rôle |
| --- | --- | --- |
| `POST` | `/auth/magic-link` | Génère un jeton `magic_links` dans D1 et envoie l'email de connexion (Resend / Postmark) |
| `GET` | `/auth/verify?token=...` | Vérifie le lien magique et pose un cookie de session `HttpOnly` signé |
| `GET` | `/dashboard` | Retourne l'état complet du client (`client`, `content`, `media`, `modifications`, `invoices`, `activity`) |
| `PUT` | `/dashboard/content` | Enregistre ou soumet le formulaire `site_contents` dans D1 |
| `POST` | `/dashboard/media` | Upload un fichier dans Cloudflare R2 (`std35-media`) et l'indexe dans `media_assets` |
| `POST` | `/dashboard/modifications` | Vérifie le quota de 3 demandes par jour (fuseau du client) dans D1 et crée une entrée `modification_requests` |
| `POST` | `/dashboard/site/validate` | Valide l'aperçu du site et déclenche le passage en mise en ligne DNS |
| `POST` | `/billing/portal` | Crée une session Stripe Billing Portal (résiliation bloquée pendant l'engagement 12 mois) |
