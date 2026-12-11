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
  if (/^\/(?:api\/)?admin(?:\/|$)/.test(path)) {
    const session = await readToken(req.cookies.get("session")?.value);
    if (session?.role !== "ADMIN")
      return new NextResponse("Forbidden", { status: 403 });
  }
  return NextResponse.next();
}
export const config = { matcher: "/:path*" };
