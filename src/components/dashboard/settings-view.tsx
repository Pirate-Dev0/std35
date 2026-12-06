"use client";

import { Mail } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import { AccountSecurity, DeleteAccount } from "./account-security";
import { useDashTheme } from "./theme";
import { buttonClass, DataList, FieldLabel, PageHeader, Section, Segmented } from "./ui";

export function SettingsView() {
  const { state } = useDashboard();
  const { theme, setTheme } = useDashTheme();
  const { client } = state;

  return (
    <div className="space-y-8">
      <PageHeader title="Paramètres" subtitle="Votre compte, l'affichage de l'espace client et l'aide." />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="space-y-10">
          <Section title="Compte" hint="Pour changer d'e-mail ou de nom de domaine, écrivez-nous : on s'en occupe.">
            <DataList
              items={[
                { label: "Nom", value: client.ownerName },
                { label: "E-mail de connexion", value: client.email },
                { label: "Commerce", value: `${client.businessName}, ${client.city}` },
                { label: "Nom de domaine", value: client.liveDomain || "À choisir ensemble" },
              ]}
            />
          </Section>

          <AccountSecurity />

          <Section
            title="Une question ?"
            hint="Vous parlez directement à la personne qui s'occupe de votre site. Réponse en moins de 24 h."
          >
            <a href="mailto:contact@std35.com?subject=Espace%20client%20STD35" className={buttonClass("secondary")}>
              <Mail className="size-4" />
              contact@std35.com
            </a>
          </Section>
        </div>

        <div className="space-y-10">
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

          <DeleteAccount />
        </div>
      </div>
    </div>
  );
}
