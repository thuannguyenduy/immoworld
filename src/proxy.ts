import { NextResponse, type NextRequest } from "next/server";

/** Optimistische Prüfung: ohne Sitzungs-Cookie direkt zum Login. Die echte Prüfung erfolgt serverseitig. */
export function proxy(request: NextRequest) {
  if (!request.cookies.has("immo_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico)$).*)"],
};
