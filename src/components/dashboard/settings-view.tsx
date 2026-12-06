"use client";

import { Mail } from "lucide-react";
import { isCloudflareApiEnabled } from "@/lib/dashboard/api";
import { useDashboard } from "@/lib/dashboard/store";
import type { SiteStatus } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import { SITE_STAGES } from "./status-meta";
import { useDashTheme } from "./theme";
import { Badge, buttonClass, DataList, FieldLabel, inputClass, PageHeader, Section, SectionTitle, Segmented } from "./ui";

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
                { label: "Nom de domaine", value: client.liveDomain },
              ]}
            />
          </Section>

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

          {/* Outils de démo : jamais montrés à un vrai client (cachés dès que l'API Cloudflare est branchée) */}
          {!isCloudflareApiEnabled && <DemoTools />}
        </div>
      </div>
    </div>
  );
}

function DemoTools() {
  const { state, setSiteStatus, resetDemoData } = useDashboard();
  const { toast } = useOverlays();

  return (
    <section className="rounded-[12px] border border-dashed border-dash-line-strong p-5">
      <div className="flex flex-wrap items-center gap-2">
        <SectionTitle>Mode démo</SectionTitle>
        <Badge tone="warn">Visible en démo seulement</Badge>
      </div>
      <p className="mt-1 text-ui text-dash-muted">
        Simule les étapes d&apos;un client pour tester l&apos;espace. Les données restent dans ce navigateur.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <FieldLabel htmlFor="demo-status">État du site</FieldLabel>
          <select
            id="demo-status"
            value={state.client.siteStatus}
            onChange={(e) => setSiteStatus(e.target.value as SiteStatus)}
            className={inputClass}
          >
            {SITE_STAGES.map((stage) => (
              <option key={stage.key} value={stage.key}>
                {stage.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            resetDemoData();
            toast("Données de démo remises à zéro.", "info");
          }}
          className={cn(buttonClass("secondary"), "shrink-0")}
        >
          Remettre à zéro
        </button>
      </div>
    </section>
  );
}
