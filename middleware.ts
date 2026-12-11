import { NextRequest, NextResponse } from "next/server";
import { readToken } from "./lib/auth";
export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (
    /(?:^|\/)\.(?:env|git)|\.(?:bak|backup|sql|sqlite|db|map|zip)(?:\/|$)/i.test(
      path,
    )
  )
    return new NextResponse(null, { status: 404 });
  if (path === "/" && (req.nextUrl.searchParams.has("q") || req.nextUrl.searchParams.has("category")))
    return NextResponse.redirect(new URL(`/shop${req.nextUrl.search}`, req.url));
  if (/^\/(?:api\/)?admin(?:\/|$)/.test(path)) {
    const session = await readToken(req.cookies.get("session")?.value);
    if (session?.role !== "ADMIN")
      return new NextResponse("Forbidden", { status: 403 });
  }
  return NextResponse.next();
}
// Skip static assets: no edge invocation for JS/CSS/images/fonts.
export const config = { matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpe?g|webp|gif|ico|css|js|woff2?)$).*)"] };
