/**
 * Clés publiques Supabase. Les NEXT_PUBLIC_* sont figées au moment du build :
 * sur Cloudflare, elles doivent être déclarées dans les variables de BUILD du Worker.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Faux tant que le projet Supabase n'est pas branché : l'espace client affiche alors un message au lieu de planter. */
export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
