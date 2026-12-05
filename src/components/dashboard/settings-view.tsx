"use client";

import Link from "next/link";
import { useDashboard } from "@/lib/dashboard/store";
import type { SiteStatus } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import { SITE_STAGES } from "./status-meta";
import { useDashTheme } from "./theme";
import { buttonClass, FieldLabel, inputClass, PageHeader, ReceiptRow, Section, Segmented } from "./ui";

export function SettingsView() {
  const { state, setSiteStatus, resetDemoData } = useDashboard();
  const { theme, setTheme } = useDashTheme();
  const { toast } = useOverlays();
  const { client } = state;
  const committed = client.monthsCompleted < client.commitmentMonths;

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
              <ReceiptRow label="Nom de domaine" value={client.liveDomain} />
            </div>
          </Section>

          <Section
            title="Résiliation"
            hint={
              committed
                ? `Engagement en cours (mois ${client.monthsCompleted} sur ${client.commitmentMonths}). Résiliable à partir du 1er octobre 2027, puis à tout moment.`
                : "Sans engagement : vous pouvez résilier à tout moment."
            }
          >
            {committed ? (
              <p className="text-[15px] text-dash-faint">Résiliation possible après le 1er octobre 2027.</p>
            ) : (
              <button type="button" className={buttonClass("danger")}>
                Résilier mon abonnement
              </button>
            )}
          </Section>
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

          <Section
            title="Mode démo"
            hint="Simule les étapes d'un client pour tester l'espace. Les données restent dans ce navigateur."
            aside={
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  toast("Données de démo remises à zéro.", "info");
                }}
                className={buttonClass("secondary", "sm")}
              >
                Remettre à zéro
              </button>
            }
          >
            <FieldLabel htmlFor="demo-status">État du site</FieldLabel>
            <select
              id="demo-status"
              value={client.siteStatus}
              onChange={(e) => setSiteStatus(e.target.value as SiteStatus)}
              className={cn(inputClass, "max-w-[320px]")}
            >
              {SITE_STAGES.map((stage) => (
                <option key={stage.key} value={stage.key}>
                  {stage.label}
                </option>
              ))}
            </select>
          </Section>
        </div>
      </div>
    </div>
  );
}
