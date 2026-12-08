import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Nouveau mot de passe — STD35" };

/** Arrivée du lien reçu par email : ?token=… (ou ?error=INVALID_TOKEN si le lien a expiré). */
export default async function NouveauMotDePassePage({ searchParams }: PageProps<"/dashboard/nouveau-mot-de-passe">) {
  const { token, error } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" ? token : null} invalid={typeof error === "string"} />;
}
