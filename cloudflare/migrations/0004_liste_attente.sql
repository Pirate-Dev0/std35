-- Liste d'attente « Bientôt pour votre métier » (encadré des articles du blog qui visent
-- d'autres commerces que les restaurants) : on prévient ces personnes quand l'offre s'ouvre à leur métier.
--   npm run db:migrate:local   puis   npm run db:migrate:remote
CREATE TABLE IF NOT EXISTS waitlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  -- Métier écrit par la personne (« coiffeur », « boulangerie »…), facultatif.
  trade TEXT,
  -- Page d'où vient l'inscription (/blog/<article>).
  source TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
