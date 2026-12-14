import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import settings from "@/config/settings_config";
import { verifyAdminSession } from "@/middlewares/verify_admin";
import { verifyUserSession } from "@/middlewares/verify_user";

const appConfig = settings();

/**
 * CORS configuration
 *
 * appConfig.appUrl should be the canonical main domain:
 * https://www.riwainvite.com
 *
 * Only this exact origin is allowed for browser API requests.
 */
const allowedOrigin = new URL(appConfig.appUrl).origin;

const allowedMethods: string[] = [
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
];

const allowedHeaders: string[] = [
  "content-type",
  "authorization",
  "x-requested-with",
  "x-csrf-token",
];
// monica limo

const allowedHeadersSet = new Set<string>(
  allowedHeaders.map((header: string) => header.toLowerCase()),
);

/**
 * Add CORS headers only when the request origin is trusted.
 *
 * Requests without an Origin header are not browser CORS requests.
 * They still require normal authentication and authorization.
 */
function applyCors(
  response: NextResponse,
  request: NextRequest,
  isApiRoute: boolean,
): NextResponse {
  if (!isApiRoute) {
    return response;
  }

  // The response depends on the Origin header, so caches must key on it.
  response.headers.append("Vary", "Origin");

  const origin = request.headers.get("origin");

  if (origin !== allowedOrigin) {
    return response;
  }

  response.headers.set("Access-Control-Allow-Origin", allowedOrigin);

  response.headers.set(
    "Access-Control-Allow-Methods",
    allowedMethods.join(", "),
  );

  response.headers.set(
    "Access-Control-Allow-Headers",
    allowedHeaders.join(", "),
  );

  response.headers.set("Access-Control-Allow-Credentials", "true");

  response.headers.set("Access-Control-Max-Age", "86400");

  return response;
}

/**
 * Return a response with CORS headers when appropriate.
 */
function apiResponse(
  response: NextResponse,
  request: NextRequest,
  isApiRoute: boolean,
): NextResponse {
  return applyCors(response, request, isApiRoute);
}

/**
 * Reusable unauthorized response.
 */
const unauthorizedResponse = (message: string): NextResponse =>
  NextResponse.json(
    {
      status: "error",
      message,
      data: null,
      error: "Unauthorized",
    },
    { status: 401 },
  );

/**
 * Clear session cookie and redirect.
 */
const clearCookieAndRedirect = (
  url: string,
  request: NextRequest,
): NextResponse => {
  const response = NextResponse.redirect(new URL(url, request.url));

  response.cookies.delete(appConfig.sessionCookieName);

  return response;
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isApiRoute = pathname === "/api" || pathname.startsWith("/api/");

  const origin = request.headers.get("origin");

  /**
   * 1. CORS ORIGIN CHECK
   *
   * Reject browser requests from any origin other than appConfig.appUrl.
   *
   * Requests without Origin are allowed through this check because
   * server-to-server clients and command-line tools may omit it.
   * They are still subject to authentication and authorization.
   */
  if (isApiRoute && origin && origin !== allowedOrigin) {
    return NextResponse.json(
      {
        status: "error",
        message: "Origin not allowed.",
        data: null,
        error: "Forbidden",
      },
      { status: 403 },
    );
  }

  /**
   * 2. CORS PREFLIGHT
   *
   * Browser preflight requests use OPTIONS and must be answered
   * before session authentication.
   */
  if (isApiRoute && request.method === "OPTIONS") {
    if (!origin || origin !== allowedOrigin) {
      return new NextResponse(null, { status: 403 });
    }

    const requestedMethod = request.headers
      .get("access-control-request-method")
      ?.toUpperCase();

    if (!requestedMethod || !allowedMethods.includes(requestedMethod)) {
      return new NextResponse(null, { status: 403 });
    }

    const requestedHeaders: string[] =
      request.headers
        .get("access-control-request-headers")
        ?.split(",")
        .map((header: string) => header.trim().toLowerCase())
        .filter(Boolean) ?? [];

    const hasDisallowedHeader = requestedHeaders.some(
      (header: string) => !allowedHeadersSet.has(header),
    );

    if (hasDisallowedHeader) {
      return new NextResponse(null, { status: 403 });
    }

    const response = new NextResponse(null, {
      status: 204,
    });

    return applyCors(response, request, true);
  }

  /**
   * 3. STRIP SPOOFED IDENTITY HEADERS
   *
   * Never trust identity headers supplied by the client.
   * These are re-injected only after session verification.
   */
  const requestHeaders = new Headers(request.headers);

  requestHeaders.delete("x-admin-id");
  requestHeaders.delete("x-admin-email");
  requestHeaders.delete("x-admin-name");

  requestHeaders.delete("x-user-id");
  requestHeaders.delete("x-user-email");
  requestHeaders.delete("x-user-name");
  requestHeaders.delete("x-user-first-name");

  /**
   * 4. ROUTE CLASSIFICATION
   */
  const isAdminApi =
    pathname.startsWith("/api/v1/admin") && !pathname.includes("/auth");

  const isAdminPage = pathname.startsWith("/admin/dashboard");

  const isUserApi =
    pathname.startsWith("/api/v1/user") && !pathname.includes("/auth");

  const isUserDashboardPage = pathname.startsWith("/user/dashboard");

  const isRootDashboardPage =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  /**
   * 5. ADMIN AUTHENTICATION
   */
  if (isAdminApi || isAdminPage) {
    const sessionCookie = request.cookies.get(
      appConfig.sessionCookieName,
    )?.value;

    if (!sessionCookie) {
      const response = isAdminApi
        ? unauthorizedResponse("No admin access. Session missing.")
        : NextResponse.redirect(new URL("/admin/login", request.url));

      return apiResponse(response, request, isAdminApi);
    }

    const admin = await verifyAdminSession(sessionCookie);

    if (!admin) {
      const response = isAdminApi
        ? unauthorizedResponse("No admin access. Session invalid or expired.")
        : clearCookieAndRedirect("/admin/login", request);

      return apiResponse(response, request, isAdminApi);
    }

    if (admin.id) {
      requestHeaders.set("x-admin-id", String(admin.id));
    }

    if (admin.email) {
      requestHeaders.set("x-admin-email", String(admin.email));
    }

    if (admin.account_name) {
      requestHeaders.set("x-admin-name", String(admin.account_name));
    }

    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

    return apiResponse(response, request, isAdminApi);
  }

  /**
   * 6. USER AUTHENTICATION
   */
  if (isUserApi || isUserDashboardPage || isRootDashboardPage) {
    const sessionCookie = request.cookies.get(
      appConfig.sessionCookieName,
    )?.value;

    if (!sessionCookie) {
      if (isUserApi) {
        return apiResponse(
          unauthorizedResponse("No user access. Session missing."),
          request,
          true,
        );
      }

      return NextResponse.redirect(
        new URL(isRootDashboardPage ? "/" : "/login", request.url),
      );
    }

    const forwardedFor = request.headers.get("x-forwarded-for");

    const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : "unknown";

    const user = await verifyUserSession(sessionCookie, ip);

    if (!user) {
      if (isUserApi) {
        return apiResponse(
          unauthorizedResponse("No user access. Session invalid or expired."),
          request,
          true,
        );
      }

      return clearCookieAndRedirect(
        isRootDashboardPage ? "/" : "/login",
        request,
      );
    }

    if (user.id) {
      requestHeaders.set("x-user-id", String(user.id));
    }

    if (user.email) {
      requestHeaders.set("x-user-email", String(user.email));
    }

    if (user.first_name) {
      requestHeaders.set("x-user-name", String(user.first_name));
    }

    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

    return apiResponse(response, request, isUserApi);
  }

  /**
   * 7. PUBLIC ROUTES AND PUBLIC API ROUTES
   *
   * Public APIs are also covered by the CORS origin check
   * because the matcher includes /api/:path*.
   */
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  return apiResponse(response, request, isApiRoute);
}

/**
 * 8. MATCHER
 *
 * Protect dashboard routes and apply the CORS policy to every API.
 */
export const config = {
  matcher: [
    "/admin/dashboard/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/user/dashboard/:path*",
    "/api/:path*",
  ],
};