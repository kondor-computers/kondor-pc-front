import { ruEnabled } from "./lib/isolation";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const localize = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!ruEnabled && /^\/ru(?:\/|$)/.test(pathname)) {
    return new NextResponse(null, { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  }
  if (/^\/uk(?:\/|$)/.test(pathname)) {
    const target = new URL(request.url);
    target.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(target, 308);
  }
  return localize(request);
}

export const config = {
  matcher: [
    "/((?!api(?:/|$)|_next(?:/|$)|_vercel(?:/|$)|styleguide(?:/|$)|images/|fonts/|.*\\.[^/]+$).*)",
    "/:locale(uk|ru)?/:section(pk|catalog|blog|promo|game-pc|legal)/:slug",
  ],
};
