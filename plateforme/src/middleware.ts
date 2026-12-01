import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from "@/lib/supabase/env";

// `middleware.ts` (runtime edge) et pas `proxy.ts` : OpenNext pour Cloudflare ne gère pas
// encore le runtime Node.js qu'impose `proxy.ts` dans Next 16. Ne pas renommer.
// Rôle : rafraîchir la session Supabase et protéger l'espace client.

const PROTECTED = ["/dashboard", "/bienvenue"];
const GUEST_ONLY = ["/connexion", "/inscription"];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!supabaseConfigured) return response;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { pathname, search } = request.nextUrl;

  if (!user && PROTECTED.some((p) => pathname.startsWith(p))) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  if (user && GUEST_ONLY.includes(pathname)) {
    const next = request.nextUrl.searchParams.get("next");
    const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  return response;
}

export const config = {
  // Uniquement l'espace client : la landing reste servie sans passer par Supabase.
  matcher: ["/dashboard/:path*", "/bienvenue", "/connexion", "/inscription", "/nouveau-mot-de-passe"],
};
