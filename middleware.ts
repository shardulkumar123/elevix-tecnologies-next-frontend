import { NextRequest, NextResponse } from "next/server";

function buildCspHeader(isDev: boolean): string {
  const scriptSrc = isDev
    ? "'self' 'unsafe-inline' 'unsafe-eval'"
    : "'self' 'unsafe-inline'";
  const connectSrc = isDev
    ? "'self' https: wss: http: ws:"
    : "'self' https: wss:";

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    `connect-src ${connectSrc}`,
    "upgrade-insecure-requests",
  ].join("; ");
}

function applySecurityHeaders(
  response: NextResponse,
  cspHeader: string,
  isSensitiveRoute: boolean
): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Content-Security-Policy", cspHeader);
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload"
  );
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );
  if (isSensitiveRoute) {
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    response.headers.set("Pragma", "no-cache");
  }
  return response;
}

export function middleware(request: NextRequest) {
  const host = request.headers.get("host");
  const { pathname } = request.nextUrl;
  const isDev = process.env.NODE_ENV !== "production";
  const cspHeader = buildCspHeader(isDev);

  const isAdminSubdomain = host?.startsWith("admin.");

  // Handle admin subdomain routing
  if (isAdminSubdomain) {
    let targetPath = `/admin${pathname === "/" ? "" : pathname}`;
    if (pathname.startsWith("/admin")) {
      const newPath = pathname.replace(/^\/admin/, "") || "/";
      targetPath = `/admin${newPath === "/" ? "" : newPath}`;
    }

    const response = NextResponse.rewrite(new URL(targetPath, request.url));
    return applySecurityHeaders(response, cspHeader, true);
  }

  // Handle maintenance mode check (applies to all non-admin routes except /maintenance)
  const maintenanceModeCookie = request.cookies.get("elevix_maintenance_mode")?.value;
  const isMaintenanceActive = maintenanceModeCookie === "true";

  const isAdminRoute = pathname.startsWith("/admin");
  const isMaintenanceRoute = pathname === "/maintenance";

  if (isMaintenanceActive && !isAdminRoute && !isMaintenanceRoute) {
    return NextResponse.redirect(new URL("/maintenance", request.url));
  }

  if (!isMaintenanceActive && isMaintenanceRoute) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  return applySecurityHeaders(response, cspHeader, isAdminRoute);
}

export const config = {
  matcher: ["/((?!api|_next|static|images|favicon.ico|.*\\..*).*)"],
};
