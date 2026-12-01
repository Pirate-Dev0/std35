import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Config minimale : pas de cache incrémental (pas d'ISR sur le site), donc pas de bucket R2 à créer.
export default defineCloudflareConfig();
