/** Connexion, inscription, mot de passe et première configuration : pleine page épurée, sans barre latérale. */
export default function CompteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div id="dash-root" className="dash-light light relative z-[60] min-h-screen bg-dash-surface text-dash-fg antialiased">
      {children}
    </div>
  );
}
