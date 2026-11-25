/**
 * Custom Domain Middleware
 *
 * 1. Rewrites clean URLs: chattbiz.com/kevtech → /store/kevtech
 * 2. Rewrites subdomains: kevtech.chattbiz.com → /store/kevtech
 * 3. Passes custom domains through for store page lookup
 */
import { NextRequest, NextResponse } from "next/server";

// Paths that should NOT be rewritten to /store/
const RESERVED_PATHS = [
  "/api", "/_next", "/favicon", "/robots", "/sitemap", "/auth", "/ceo",
  "/legal", "/embed", "/icon", "/logo", "/apple", "/store",
];

export function middleware(req: NextRequest) {
  const host = req.headers.get("host") || "";
  const path = req.nextUrl.pathname;

  // Skip for vercel URLs and localhost
  if (host.endsWith(".vercel.app") || host === "localhost:3000" || host === "127.0.0.1:3000") {
    return NextResponse.next();
  }

  // Handle subdomains (kevtech.chattbiz.com → /store/kevtech)
  if (host.endsWith(".chattbiz.com") && host !== "www.chattbiz.com") {
    const subdomain = host.replace(".chattbiz.com", "");
    if (!subdomain || subdomain === "www") {
      return NextResponse.next();
    }
    const url = req.nextUrl.clone();
    url.pathname = `/store/${subdomain}`;
    return NextResponse.rewrite(url);
  }

  // Handle clean URLs on main domain (chattbiz.com/kevtech → /store/kevtech)
  if (host === "www.chattbiz.com" || host === "chattbiz.com") {
    // Skip reserved paths
    if (RESERVED_PATHS.some((p) => path === p || path.startsWith(p + "/"))) {
      return NextResponse.next();
    }

    // Skip root path
    if (path === "/") {
      return NextResponse.next();
    }

    // Skip static files
    if (path.includes(".")) {
      return NextResponse.next();
    }

    // Rewrite /kevtech → /store/kevtech
    const url = req.nextUrl.clone();
    url.pathname = `/store${path}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon|robots|sitemap).*)"],
};
