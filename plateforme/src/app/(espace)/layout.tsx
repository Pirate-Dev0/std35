import type { Metadata, Viewport } from "next";
import { ESPACE_STYLES } from "@/components/espace/styles";
import { supabaseConfigured } from "@/lib/supabase/env";
import { AuthShell, Alert } from "@/components/espace/auth-ui";

export const metadata: Metadata = {
  // L'espace client n'a rien à faire dans Google.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#F9F9F9",
};

/** Espace client (connexion, inscription, dashboard) : thème clair repris de Revna. */
export default function EspaceLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="espace">
      <style dangerouslySetInnerHTML={{ __html: ESPACE_STYLES }} />
      {supabaseConfigured ? (
        children
      ) : (
        <AuthShell>
          <h1>Espace client bientôt ouvert</h1>
          <p className="sub">La connexion n&apos;est pas encore branchée sur ce site.</p>
          <Alert tone="info">
            Variables manquantes : <code>NEXT_PUBLIC_SUPABASE_URL</code> et <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (voir le
            README de la plateforme).
          </Alert>
        </AuthShell>
      )}
    </div>
  );
}
