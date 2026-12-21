import { isolated } from "@/lib/isolation";
import { robotsText } from "@/lib/seo/discovery";

export function GET() {
  return new Response(robotsText(isolated), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": isolated ? "no-store" : "public, s-maxage=3600",
    },
  });
}
