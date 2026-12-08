"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { iconButtonClass } from "@/components/dashboard/ui";
import { authClient } from "@/lib/auth/client";

/** Barre du haut de l'admin : logo, lien vers la liste, compte connecté et déconnexion. */
export function AdminHeader({ email }: { email: string }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    router.replace("/dashboard/connexion");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b border-dash-line bg-dash-surface/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-4 px-4 sm:px-6">
        <Link href="/admin" className="flex items-center gap-2.5">
          <Logo className="h-6 w-auto" />
          <span className="rounded-full bg-dash-fg px-2 py-0.5 text-meta font-semibold text-dash-surface">Admin</span>
        </Link>
        <nav className="flex items-center gap-1 text-ui font-medium">
          <Link href="/admin" className="rounded-[8px] px-2.5 py-1.5 text-dash-fg hover:bg-dash-hover">
            Clients
          </Link>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1">
          <span className="hidden truncate text-meta text-dash-muted sm:block">{email}</span>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            aria-label="Se déconnecter"
            title="Se déconnecter"
            className={iconButtonClass()}
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
