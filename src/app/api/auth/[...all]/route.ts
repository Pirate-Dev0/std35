// Toutes les routes de Better Auth : /api/auth/sign-up/email, /api/auth/sign-in/social, /api/auth/callback/google…
import { getAuth } from "@/lib/auth/server";

async function handle(request: Request) {
  const auth = await getAuth();
  return auth.handler(request);
}

export { handle as GET, handle as POST };
