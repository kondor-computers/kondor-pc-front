import { statSync } from "node:fs";
import { localEditor } from "@/lib/isolation";

export const dynamic = "force-dynamic";
export function GET() {
  if (!localEditor || process.env.KONDOR_STAGE_PREVIEW !== "1") {
    return new Response(null, { status: 404 });
  }
  return new Response(String(statSync(".local/cms-rehearsal.json").mtimeMs), {
    headers: { "Cache-Control": "no-store" },
  });
}
