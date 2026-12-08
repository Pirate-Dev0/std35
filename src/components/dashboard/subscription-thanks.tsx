"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, FileText, Loader2 } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonClass, ReceiptRow } from "./ui";
import { euros, formatDate } from "./format";

/** Paiement pas encore confirmé par Stripe : on recharge toutes les 3 s, 10 fois au plus (30 s). */
const POLL_EVERY_MS = 3000;
const POLL_MAX = 10;

type Props = {
  active: boolean;
  firstName: string;
  businessName: string;
  founder: boolean;
  monthlyPrice: number;
  paymentMethod: string;
  nextBillingDate: string;
  commitmentMonths: number;
  commitmentEnd: string;
  liveDomain: string;
  invoiceNumber: string;
  invoicePdfUrl: string;
};

/** Page « Merci » après le paiement de l'abonnement : confirmation, récapitulatif, et la suite. */
export function SubscriptionThanks(props: Props) {
  return (
    <div className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-[520px] justify-center">
        <Logo className="h-9 w-auto" />
      </div>

      <main className="mx-auto my-10 w-full max-w-[520px]">
        {props.active ? <Confirmed {...props} /> : <Pending />}
      </main>

      <p className="text-center text-meta text-dash-muted">
        Une question ? Écrivez à{" "}
        <a href="mailto:contact@std35.com" className="font-medium text-dash-fg underline underline-offset-4">
          contact@std35.com
        </a>
      </p>
    </div>
  );
}

function Confirmed({
  firstName,
  businessName,
  founder,
  monthlyPrice,
  paymentMethod,
  nextBillingDate,
  commitmentMonths,
  commitmentEnd,
  liveDomain,
  invoiceNumber,
  invoicePdfUrl,
}: Props) {
  const steps = [
    {
      title: "On met votre site en ligne",
      text: liveDomain
        ? `On branche ${liveDomain} et on active le cadenas HTTPS. Vous recevez le lien final dès que c'est prêt.`
        : "On branche votre nom de domaine et on active le cadenas HTTPS. Vous recevez le lien final dès que c'est prêt.",
    },
    {
      title: "Vous gardez la main",
      text: "Carte, horaires, photos et coordonnées : modifiez-les vous-même depuis votre espace, à tout moment.",
    },
    {
      title: "On s'occupe du reste",
      text: "Une retouche de design ou de texte ? Envoyez une demande depuis votre espace, on s'en charge.",
    },
  ];

  return (
    <>
      <div className="flex flex-col items-center text-center">
        <span className="thanks-pop flex size-16 items-center justify-center rounded-full bg-dash-ok-soft">
          <span className="flex size-11 items-center justify-center rounded-full bg-dash-ok text-white">
            <Check className="size-6" strokeWidth={3} />
          </span>
        </span>
        <h1 className="mt-6 font-wide text-title font-extrabold tracking-[-0.01em] text-dash-fg">
          Merci{firstName ? `, ${firstName}` : ""} !
        </h1>
        <p className="mt-2 max-w-[420px] text-body text-dash-fg-2">
          L&apos;abonnement de <span className="font-semibold text-dash-fg">{businessName}</span> est actif.
          {founder ? " Bienvenue parmi nos clients fondateurs : votre tarif est bloqué à vie." : " Bienvenue chez STD35."}
        </p>
      </div>

      <section aria-label="Récapitulatif" className="mt-8 rounded-[12px] border border-dash-line bg-dash-card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h2 font-bold text-dash-fg">Votre abonnement</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-dash-ok-soft px-2.5 py-1 text-meta font-semibold text-dash-ok-fg">
            <span className="size-1.5 rounded-full bg-dash-ok" />
            Actif
          </span>
        </div>

        <div className="mt-5 space-y-2.5">
          <ReceiptRow label="Site vitrine tout compris" value={`${euros(monthlyPrice)} HT / mois`} strong />
          <ReceiptRow label="Création du site" value="Offerte" />
          <ReceiptRow label="Hébergement, domaine, HTTPS" value="Inclus" />
          {paymentMethod && <ReceiptRow label="Paiement" value={paymentMethod} />}
          {nextBillingDate && <ReceiptRow label="Prochain prélèvement" value={formatDate(nextBillingDate)} />}
          {commitmentEnd && (
            <ReceiptRow label={`Engagement ${commitmentMonths} mois`} value={`jusqu'au ${formatDate(commitmentEnd)}`} />
          )}
        </div>

        <p className="mt-4 text-meta text-dash-muted">TVA non applicable, art. 293 B du CGI.</p>

        {invoicePdfUrl && (
          <a
            href={invoicePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonClass("secondary", "sm")} mt-5`}
          >
            <FileText className="size-4" />
            Télécharger la facture{invoiceNumber ? ` ${invoiceNumber}` : ""}
          </a>
        )}
      </section>

      <section aria-label="La suite" className="mt-4 rounded-[12px] border border-dash-line bg-dash-card p-5 sm:p-6">
        <h2 className="text-h2 font-bold text-dash-fg">Et maintenant ?</h2>
        <ol className="mt-5 space-y-4">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-dash-accent-soft text-meta font-bold text-dash-accent-fg">
                {index + 1}
              </span>
              <div>
                <p className="text-ui font-semibold text-dash-fg">{step.title}</p>
                <p className="mt-0.5 text-ui text-dash-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 flex justify-center">
        {/* ?bienvenue=1 : le tableau de bord lance les confettis à l'arrivée. */}
        <Link href="/dashboard?bienvenue=1" className={buttonClass("primary")}>
          Accéder à mon espace
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </>
  );
}

/** Retour de Stripe plus rapide que sa confirmation : on patiente, puis on propose de continuer. */
function Pending() {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  const waiting = tries < POLL_MAX;

  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => {
      router.refresh();
      setTries((count) => count + 1);
    }, POLL_EVERY_MS);
    return () => window.clearTimeout(timer);
  }, [router, tries, waiting]);

  return (
    <div className="flex flex-col items-center text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-dash-accent-soft text-dash-accent-fg">
        <Loader2 className="size-7 animate-spin" />
      </span>
      <h1 className="mt-6 font-wide text-stat font-extrabold tracking-[-0.01em] text-dash-fg">
        Paiement en cours de confirmation
      </h1>
      <p className="mt-2 max-w-[400px] text-body text-dash-fg-2">
        {waiting
          ? "Stripe nous confirme votre paiement, ça ne prend que quelques secondes. Ne fermez pas cette page."
          : "La confirmation prend un peu plus de temps que prévu. Si votre paiement est passé, votre espace se mettra à jour tout seul dans quelques minutes."}
      </p>
      {!waiting && (
        <Link href="/dashboard" className={`${buttonClass("primary")} mt-8`}>
          Accéder à mon espace
          <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}
