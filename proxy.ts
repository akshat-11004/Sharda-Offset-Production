import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return NextResponse.next();

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const expectedOrigin = host && `${request.nextUrl.protocol}//${host}`;
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      (origin && origin !== request.nextUrl.origin && origin !== expectedOrigin)) {
    return NextResponse.json({ ok: false, success: false, error: "Request origin is not allowed." }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/admin/:path*", "/api/auth/:path*", "/api/enquiries", "/api/analytics"],
};
