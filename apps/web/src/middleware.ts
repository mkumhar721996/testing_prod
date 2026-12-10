import { NextResponse, type NextRequest } from "next/server";
import { signInRedirect } from "@/lib/return-to";

export function middleware(request: NextRequest) {
  if (request.cookies.get("session")?.value) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(signInRedirect(pathname + search), request.url));
}

export const config = { matcher: ["/cart", "/checkout"] };
