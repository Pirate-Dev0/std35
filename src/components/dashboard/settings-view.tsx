"use client";

import Link from "next/link";
import { ArrowUpRight, Lock, Mail, RotateCcw } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { SiteStatus } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { SITE_STAGES } from "./status-meta";
import { useOverlays } from "./overlays";
import { useDashTheme } from "./theme";
import { buttonClass, Card, CardHint, CardTitle, FieldLabel, inputClass, PageHeader, Segmented } from "./ui";

export function SettingsView() {
  const { state, setSiteStatus, resetDemoData } = useDashboard();
  const { theme, setTheme } = useDashTheme();
  const { toast } = useOverlays();
  const { client } = state;
  const committed = client.monthsCompleted < client.commitmentMonths;

  return (
    <div className="space-y-8">
      <PageHeader title="Paramètres" subtitle="Votre compte, l'apparence de l'espace client et l'aide." />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Card>
            <CardTitle>Compte</CardTitle>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ReadOnly label="Nom" value={client.ownerName} />
              <ReadOnly label="Email de connexion" value={client.email} />
              <ReadOnly label="Commerce" value={client.businessName} />
              <ReadOnly label="Ville" value={client.city} />
              <div className="sm:col-span-2">
                <ReadOnly label="Nom de domaine (à votre nom)" value={client.liveDomain} />
              </div>
            </div>
            <CardHint className="mt-3">
              Pour changer d&apos;email ou de nom de domaine, écrivez-nous : on s&apos;en charge.
            </CardHint>
          </Card>

          <Card>
            <CardTitle>Résiliation</CardTitle>
            <CardHint>
              {committed
                ? `Engagement en cours : mois ${client.monthsCompleted} sur ${client.commitmentMonths}. La résiliation sera possible à partir du 1er octobre 2027, puis à tout moment.`
                : "Votre abonnement est sans engagement : vous pouvez le résilier à tout moment."}
            </CardHint>
            <button
              type="button"
              disabled={committed}
              className={cn(buttonClass(committed ? "secondary" : "danger"), "mt-4 w-full")}
            >
              {committed && <Lock className="size-3.5" />}
              {committed ? "Disponible après le 1er oct. 2027" : "Résilier mon abonnement"}
            </button>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardTitle>Apparence</CardTitle>
            <FieldLabel className="mt-4">Thème de l&apos;espace client</FieldLabel>
            <Segmented
              ariaLabel="Thème"
              value={theme}
              onChange={setTheme}
              options={[
                { value: "light", label: "Clair" },
                { value: "dark", label: "Sombre" },
              ]}
            />
          </Card>

          <Card>
            <CardTitle>Besoin d&apos;aide ?</CardTitle>
            <CardHint>Vous parlez directement à la personne qui gère votre site. Réponse en moins de 24 h.</CardHint>
            <a
              href="mailto:contact@std35.com?subject=Support%20Espace%20Client%20STD35"
              className="mt-4 flex items-center justify-between rounded-[12px] border border-dash-line px-4 py-3 text-[13.5px] font-medium text-dash-fg transition-colors hover:bg-dash-hover"
            >
              <span className="flex items-center gap-2.5">
                <Mail className="size-4 text-dash-muted" />
                contact@std35.com
              </span>
              <ArrowUpRight className="size-4 text-dash-faint" />
            </a>
            <Link href="/" className={cn(buttonClass("ghost", "sm"), "mt-2")}>
              Retour au site STD35
            </Link>
          </Card>

          <Card className="border-dashed">
            <CardTitle
              aside={
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    toast("Données de démo réinitialisées.", "info");
                  }}
                  className={buttonClass("ghost", "sm")}
                >
                  <RotateCcw className="size-3.5" />
                  Réinitialiser
                </button>
              }
            >
              Mode démo
            </CardTitle>
            <CardHint>Simule les étapes du cycle client pour tester l&apos;espace (données locales).</CardHint>
            <FieldLabel htmlFor="demo-status" className="mt-4">
              État du site
            </FieldLabel>
            <select
              id="demo-status"
              value={client.siteStatus}
              onChange={(e) => setSiteStatus(e.target.value as SiteStatus)}
              className={inputClass}
            >
              {SITE_STAGES.map((stage) => (
                <option key={stage.key} value={stage.key}>
                  {stage.label}
                </option>
              ))}
            </select>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex h-10 items-center truncate rounded-[10px] border border-dash-line bg-dash-subtle px-3 text-[13.5px] text-dash-fg">
        {value}
      </div>
    </div>
  );
}
