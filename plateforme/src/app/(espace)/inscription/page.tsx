import type { Metadata } from "next";
import { site } from "@/config/site";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: `Créer mon compte — ${site.name}` };

export default async function InscriptionPage({ searchParams }: PageProps<"/inscription">) {
  const params = await searchParams;
  // Rattrapage : un compte non confirmé qui tente de se connecter revient ici pour saisir son code.
  const verifyEmail = params.verify && typeof params.email === "string" ? params.email : null;
  return <SignupForm verifyEmail={verifyEmail} />;
}
