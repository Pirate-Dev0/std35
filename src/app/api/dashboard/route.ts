import { requireClient, stateResponse } from "@/lib/dashboard/request";

export async function GET() {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  return stateResponse(ctx);
}
