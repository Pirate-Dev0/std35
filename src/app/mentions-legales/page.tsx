import type { Metadata } from "next";
import { Footer } from "@/components/landing/footer";
import { Nav } from "@/components/landing/nav";
import { legal } from "@/config/legal";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `Mentions légales — ${site.name}`,
  description: `Mentions légales du site ${site.name} : éditeur, hébergeur, données personnelles.`,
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

          <Section title="Données personnelles">
            <p>
              Ce site ne contient aucun formulaire et n&apos;utilise ni cookie publicitaire ni outil de mesure
              d&apos;audience. L&apos;hébergeur peut enregistrer des données techniques de connexion (adresse IP,
              date, page consultée) pour assurer la sécurité du service.
            </p>
            <p>
              La prise de rendez-vous passe par un service externe, qui applique sa propre politique de
              confidentialité.
            </p>
            <p>
              Conformément au RGPD, vous pouvez demander l&apos;accès, la rectification ou la suppression de vos
              données en écrivant à{" "}
              {p.email ? (
                <a className="text-paper underline underline-offset-4" href={`mailto:${p.email}`}>{p.email}</a>
              ) : (
                <Field value={null} label="email professionnel" />
              )}
              . Vous pouvez aussi adresser une réclamation à la CNIL (
              <a className="text-paper underline underline-offset-4" href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">
                cnil.fr
              </a>
              ).
            </p>
          </Section>
        </main>
        <Footer />
      </div>
    </div>
  );
}
