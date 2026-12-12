import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/landing/footer";
import { Nav } from "@/components/landing/nav";
import { legal } from "@/config/legal";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `Mentions légales — ${site.name}`,
  description: `Mentions légales du site ${site.name} : éditeur, hébergeur, données personnelles et cookies.`,
  alternates: { canonical: "/mentions-legales" },
};

/** Affiche la valeur, ou un repère bien visible tant qu'elle n'est pas renseignée. */
function Field({ value, label }: { value: string | null; label: string }) {
  if (value) return <>{value}</>;
  return (
    <span className="rounded border border-dashed border-amber-400/60 px-1.5 py-0.5 text-amber-300">
      À compléter : {label}
    </span>
  );
}

function Mail({ email }: { email: string | null }) {
  if (!email) return <Field value={null} label="email professionnel" />;
  return (
    <a className="text-paper underline underline-offset-4" href={`mailto:${email}`}>
      {email}
    </a>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-8">
      <h2 className="text-2xl font-bold tracking-[-0.03em]">{title}</h2>
      <div className="flex flex-col gap-3 text-base leading-[1.7] text-dim [&_strong]:font-medium [&_strong]:text-paper">
        {children}
      </div>
    </section>
  );
}

export default function MentionsLegales() {
  const { publisher: p, host: h } = legal;

  return (
    <div className="min-h-screen bg-dots text-paper">
      <div className="mx-auto max-w-[1120px] px-6">
        <Nav />
        <main className="mx-auto flex max-w-[720px] flex-col gap-10 pt-10 pb-24">
          <header className="flex flex-col gap-4">
            <h1 className="text-[clamp(40px,6vw,64px)] leading-none font-extrabold tracking-[-0.055em]">
              Mentions légales
            </h1>
            <p className="text-[15px] text-faint">Dernière mise à jour : {legal.updatedAt}</p>
          </header>

          <Section title="Éditeur du site">
            <p>
              Le site {site.name} est édité par <strong><Field value={p.name} label="prénom et nom" /></strong>,{" "}
              {p.status}.
            </p>
            <ul className="flex flex-col gap-1.5">
              <li>SIRET : <Field value={p.siret} label="numéro SIRET" /></li>
              <li>Adresse : <Field value={p.address} label="adresse" /></li>
              <li>Email : {p.email ? <a className="text-paper underline underline-offset-4" href={`mailto:${p.email}`}>{p.email}</a> : <Field value={null} label="email professionnel" />}</li>
              <li>Téléphone : <Field value={p.phone} label="téléphone" /></li>
            </ul>
            <p>{p.vatNotice}</p>
            <p>
              Directeur de la publication : <Field value={p.name} label="prénom et nom" />.
            </p>
          </Section>

          <Section title="Hébergement">
            <p>
              Le site est hébergé par <strong>{h.name}</strong>, {h.address}.
            </p>
            <p>
              Téléphone : <Field value={h.phone} label="téléphone de l'hébergeur" />. Site :{" "}
              <a className="text-paper underline underline-offset-4" href={h.website} target="_blank" rel="noopener noreferrer">
                {h.website.replace("https://", "")}
              </a>
            </p>
          </Section>

          <Section title="Propriété intellectuelle">
            <p>
              Les textes, le logo et la mise en page de ce site appartiennent à son éditeur, sauf mention
              contraire. Toute reproduction, même partielle, sans autorisation écrite est interdite.
            </p>
          </Section>

          <section id="donnees" className="scroll-mt-24">
            <Section title="Données personnelles">
              <p>
                <strong>Responsable du traitement :</strong> <Field value={p.name} label="prénom et nom" />,{" "}
                {p.status}, joignable à <Mail email={p.email} />.
              </p>
              <p>
                <strong>Ce qui est collecté et pourquoi.</strong> Pour créer et gérer l&apos;espace client et
                l&apos;abonnement : nom, e-mail, informations sur le commerce, contenus du site (textes, photos, carte,
                horaires), demandes de modification et historique de facturation. Base légale : l&apos;exécution du
                contrat (CGV) et, pour les factures, nos obligations comptables.
              </p>
              <p>
                <strong>Paiement.</strong> Les paiements passent par Stripe. STD35 ne voit ni ne garde les numéros de
                carte ou d&apos;IBAN : seuls le type de moyen de paiement et ses 4 derniers chiffres sont affichés dans
                l&apos;espace client.
              </p>
              <p>
                <strong>Qui y a accès.</strong> STD35 et ses sous-traitants techniques, uniquement pour faire
                fonctionner le service : Cloudflare (hébergement, base de données, fichiers, e-mails reçus), Stripe
                (paiements), Resend (e-mails envoyés) et Google si vous choisissez de vous connecter avec Google.
                Certains sont établis aux États-Unis ; ces transferts sont encadrés par le Data Privacy Framework
                UE–États-Unis ou les clauses contractuelles types de la Commission européenne. Aucune donnée n&apos;est
                vendue. Seule exception, et uniquement si vous l&apos;acceptez sur le bandeau cookies : TikTok reçoit
                les visites et inscriptions venant de ses publicités (voir « Cookies » ci-dessous).
              </p>
              <p>
                <strong>Combien de temps.</strong> Les données du compte sont gardées tant que le compte existe. Les
                contenus d&apos;un site dont l&apos;abonnement est terminé suivent l&apos;article 12 des{" "}
                <Link className="text-paper underline underline-offset-4" href="/cgv">
                  CGV
                </Link>
                . Les factures sont conservées dix ans (obligation comptable).
              </p>
              <p id="cookies" className="scroll-mt-24">
                <strong>Cookies.</strong> Un cookie de session sert à vous garder connecté à l&apos;espace client : il
                est indispensable et ne demande pas de consentement. L&apos;hébergeur peut enregistrer des données
                techniques de connexion (adresse IP, date, page consultée) pour la sécurité du service.
              </p>
              <p>
                <strong>Mesure des publicités (pixel TikTok).</strong> Seulement si vous cliquez sur « Accepter » dans le
                bandeau cookies, le site charge le pixel de TikTok. Il dépose des cookies TikTok et transmet à TikTok la
                page visitée, des informations techniques (adresse IP, navigateur, appareil) et, le cas échéant, le fait
                que vous avez créé un compte ou souscrit l&apos;abonnement. But : savoir si nos publicités sur TikTok
                amènent des visites et des clients. Base légale : votre consentement, valable 6 mois puis redemandé. Si
                vous refusez, rien n&apos;est chargé. Vous pouvez changer d&apos;avis à tout moment avec le lien
                « Cookies » en bas des pages. TikTok traite ces données selon sa propre politique de confidentialité (
                <a className="text-paper underline underline-offset-4" href="https://www.tiktok.com/legal/privacy-policy-eea" target="_blank" rel="noopener noreferrer">
                  tiktok.com
                </a>
                ).
              </p>
              <p>
                <strong>Vos droits.</strong> Vous pouvez demander l&apos;accès à vos données, leur rectification, leur
                suppression, leur portabilité ou vous opposer à un traitement en écrivant à <Mail email={p.email} />.
                Vous pouvez aussi adresser une réclamation à la CNIL (
                <a className="text-paper underline underline-offset-4" href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">
                  cnil.fr
                </a>
                ).
              </p>
            </Section>
          </section>
        </main>
        <Footer />
      </div>
    </div>
  );
}
