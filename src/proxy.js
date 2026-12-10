import { NextResponse } from "next/server";

export function proxy(request) {
  const { pathname } = request.nextUrl;

  // Skip health endpoint
  if (pathname === "/api/health" || pathname === "/api/v1/graphql") {
    return NextResponse.next();
  }

  const authToken = request.headers.get("authorization")?.split("Bearer ")[1];

  if (!authToken) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
