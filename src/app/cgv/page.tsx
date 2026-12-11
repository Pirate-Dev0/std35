import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/landing/footer";
import { Nav } from "@/components/landing/nav";
import { cgv, type CgvBlock } from "@/config/cgv";
import { legal } from "@/config/legal";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: `Conditions générales de vente — ${site.name}`,
  description: `CGV de l'abonnement ${site.name} : prix, sans engagement, résiliation, paiement, rétractation.`,
  alternates: { canonical: "/cgv" },
};

/** Passage encore à compléter : bien visible tant qu'il reste dans le texte. */
function Todo({ children }: { children: ReactNode }) {
  return (
    <span className="rounded border border-dashed border-amber-400/60 px-1.5 py-0.5 text-amber-300">
      À compléter : {children}
    </span>
  );
}

/** Texte des CGV → JSX : **gras** et [[à compléter]]. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[\[[^\]]+\]\])/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith("[[") && part.endsWith("]]")) return <Todo key={i}>{part.slice(2, -2)}</Todo>;
        return part;
      })}
    </>
  );
}

function Block({ block }: { block: CgvBlock }) {
  if (typeof block !== "string") {
    const items = block.items.map((item) => (
      <li key={item}>
        <Rich text={item} />
      </li>
    ));
    return block.list === "numbers" ? (
      <ol className="flex list-decimal flex-col gap-1.5 pl-5">{items}</ol>
    ) : (
      <ul className="flex list-disc flex-col gap-1.5 pl-5">{items}</ul>
    );
  }
  if (block.startsWith("_") && block.endsWith("_")) return <p className="italic">{block.slice(1, -1)}</p>;
  return (
    <p>
      <Rich text={block} />
    </p>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-4 border-t border-line pt-8">
      <h2 className="text-2xl font-bold tracking-[-0.03em]">{title}</h2>
      <div className="flex flex-col gap-3 text-base leading-[1.7] text-dim [&_strong]:font-medium [&_strong]:text-paper">
        {children}
      </div>
    </section>
  );
}

export default function Cgv() {
  const p = legal.publisher;

  return (
    <div className="min-h-screen bg-dots text-paper">
      <div className="mx-auto max-w-[1120px] px-6">
        <Nav />
        <main className="mx-auto flex max-w-[720px] flex-col gap-10 pt-10 pb-24">
          <header className="flex flex-col gap-4">
            <h1 className="text-[clamp(40px,6vw,64px)] leading-none font-extrabold tracking-[-0.055em]">
              Conditions générales de vente
            </h1>
            <p className="text-[15px] text-faint">Version du {cgv.versionLabel}</p>
          </header>

          <Section id="vendeur" title="Article 1 — Qui vend">
            <p>Le service {site.name}, accessible sur std35.com, est proposé par :</p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              <li>{p.name ? `${p.name}, ${p.status}` : <Todo>prénom et nom</Todo>}</li>
              <li>SIRET : {p.siret ?? <Todo>numéro SIRET</Todo>}</li>
              <li>Adresse : {p.address ?? <Todo>adresse</Todo>}</li>
              <li>E-mail : {p.email ?? <Todo>e-mail</Todo>}</li>
              <li>{p.vatNotice}</li>
            </ul>
            <p>Ci-après « STD35 » ou « le Prestataire ».</p>
          </Section>

          {cgv.articles.map((article) => (
            <Section key={article.id} id={article.id} title={article.title}>
              {article.blocks.map((block, i) => (
                <Block key={i} block={block} />
              ))}
            </Section>
          ))}
        </main>
        <Footer />
      </div>
    </div>
  );
}
