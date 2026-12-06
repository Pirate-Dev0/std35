"use client";

import Link from "next/link";
import { commitmentEnd } from "@/lib/dashboard/format";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import { AccountSecurity, DeleteAccount } from "./account-security";
import { useDashTheme } from "./theme";
import { buttonClass, FieldLabel, PageHeader, ReceiptRow, Section, Segmented } from "./ui";

export function SettingsView() {
  const { state } = useDashboard();
  const { theme, setTheme } = useDashTheme();
  const { client } = state;
  // Engagement de 12 mois compté à partir du démarrage de l'abonnement (aucun tant qu'il n'a pas commencé).
  const subscribed = client.commitmentStartDate !== "";
  const committed = subscribed && client.monthsCompleted < client.commitmentMonths;
  const commitmentEndDate = subscribed ? commitmentEnd(client.commitmentStartDate, client.commitmentMonths) : "";

  return (
    <div className="space-y-12">
      <PageHeader title="Paramètres" subtitle="Votre compte, l'affichage de l'espace client et l'aide." />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
        <div className="space-y-12">
          <Section
            title="Compte"
            hint="Pour changer d'email ou de nom de domaine, écrivez-nous : on s'en occupe."
          >
            <div className="space-y-2">
              <ReceiptRow label="Nom" value={client.ownerName} />
              <ReceiptRow label="Email de connexion" value={client.email} />
              <ReceiptRow label="Commerce" value={client.businessName} />
              <ReceiptRow label="Ville" value={client.city} />
              <ReceiptRow label="Nom de domaine" value={client.liveDomain || "À choisir ensemble"} />
            </div>
          </Section>

          <AccountSecurity />

          {subscribed && (
          <Section
            title="Résiliation"
            hint={
              committed
                ? `Engagement en cours (mois ${client.monthsCompleted} sur ${client.commitmentMonths}). Résiliable à partir du ${commitmentEndDate}, puis à tout moment.`
                : "Sans engagement : vous pouvez résilier à tout moment."
            }
          >
            {committed ? (
              <p className="text-[15px] text-dash-faint">Résiliation possible à partir du {commitmentEndDate}.</p>
            ) : (
              <button type="button" className={buttonClass("danger")}>
                Résilier mon abonnement
              </button>
            )}
          </Section>
          )}
        </div>

        <div className="space-y-12">
          <Section title="Affichage">
            <FieldLabel>Thème de l&apos;espace client</FieldLabel>
            <Segmented
              ariaLabel="Thème"
              value={theme}
              onChange={setTheme}
              options={[
                { value: "light", label: "Clair" },
                { value: "dark", label: "Sombre" },
              ]}
            />
          </Section>

          <Section
            title="Une question ?"
            hint="Vous parlez directement à la personne qui s'occupe de votre site. Réponse en moins de 24 h."
          >
            <a
              href="mailto:contact@std35.com?subject=Espace%20client%20STD35"
              className={buttonClass("ghost")}
            >
              contact@std35.com
            </a>
            <div className="mt-4">
              <Link href="/" className={cn(buttonClass("ghost"), "text-dash-muted")}>
                Retour au site STD35
              </Link>
            </div>
          </Section>

          <DeleteAccount />
        </div>
      </div>
    </div>
  );
}
