import type { Metadata } from "next";
import { site } from "@/config/site";
import { safeNext } from "@/lib/safe-next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: `Connexion — ${site.name}` };

export default async function ConnexionPage({ searchParams }: PageProps<"/connexion">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  const failed = params.error === "auth_failed";
  return <LoginForm next={next} failed={failed} />;
}
