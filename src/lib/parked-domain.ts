// parked-domain.ts — Keeps the old domain (seedinamerica.org) "parked".
//
// Visitors to the root of the old domain see only the "Redirecting…" spinner.
// Any suffix path on the old domain (e.g. seedinamerica.org/user@example.com/contract)
// is immediately redirected to https://seedinamerica.org/redirect.
// The real site is served on seedin.site.
//
// This only affects web pages. Email (Resend) uses DNS records, which this
// code never touches, so sending from info@seedinamerica.org keeps working.

// Destination for any visitor arriving on a non-seedin.site domain (e.g. upm.lovable.app)
// or with a subpath on seedinamerica.org.
export const REDIRECT_TARGET_URL = "https://seedinamerica.org/redirect";

const FULL_SITE_HOSTS = new Set(["seedin.site", "www.seedin.site"]);
const PARKED_HOSTS = new Set(["seedinamerica.org", "www.seedinamerica.org"]);

// Paths that must keep working on the old domain without being redirected
// (webhooks, health check, images used in emails, the push service worker,
// and the /redirect page itself).
const ALLOWED_PREFIXES = ["/api/", "/email-assets/", "/redirect"];
const ALLOWED_EXACT = new Set(["/sw.js", "/favicon.ico", "/robots.txt"]);

export function isLocalOrPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.startsWith("id-preview--") ||
    host.endsWith(".lovableproject.com")
  );
}

export function shouldRedirectHost(hostname: string, pathname = "/"): boolean {
  const host = hostname.toLowerCase();
  if (FULL_SITE_HOSTS.has(host)) return false;
  if (isLocalOrPreviewHost(host)) return false;

  // Never redirect allowed system paths or the redirect page itself
  if (ALLOWED_EXACT.has(pathname)) return false;
  if (ALLOWED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false;

  // On the parked domain (seedinamerica.org):
  // The exact root "/" stays parked (returns false).
  // Any suffix / subpath (e.g. /user@domain.com/contract) redirects to /redirect.
  if (PARKED_HOSTS.has(host)) {
    const cleanPath = pathname.replace(/\/+$/, "") || "/";
    return cleanPath !== "/";
  }

  // Any other host (e.g. upm.lovable.app) redirects every path
  return true;
}

export function getDomainRedirectResponse(request: Request): Response | null {
  const url = new URL(request.url);
  if (!shouldRedirectHost(url.hostname, url.pathname)) return null;
  return new Response(null, {
    status: 302,
    headers: {
      location: REDIRECT_TARGET_URL,
      "cache-control": "no-store",
    },
  });
}

export function isParkedRequest(request: Request): boolean {
  const url = new URL(request.url);
  if (!PARKED_HOSTS.has(url.hostname.toLowerCase())) return false;
  if (ALLOWED_EXACT.has(url.pathname)) return false;
  if (ALLOWED_PREFIXES.some((p) => url.pathname.startsWith(p))) return false;

  // Only the exact root stays on the parked page; any other path is redirected
  const cleanPath = url.pathname.replace(/\/+$/, "") || "/";
  return cleanPath === "/";
}

const PARKED_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Redirecting…</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 20px;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      background: #f7f7f5; color: #1a1a1a; text-align: center; padding: 24px;
    }
    .spinner {
      width: 48px; height: 48px; border-radius: 50%;
      border: 4px solid #dfe6e1; border-top-color: #1d4f33;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    h1 { font-size: 1.15rem; font-weight: 600; }
    @media (prefers-color-scheme: dark) {
      body { background: #111312; color: #f1f1f1; }
      .spinner { border-color: #2a302c; border-top-color: #6fbf8e; }
    }
  </style>
</head>
<body>
  <div class="spinner" role="status" aria-label="Loading"></div>
  <h1>Redirecting…</h1>
</body>
</html>`;

export function parkedResponse(): Response {
  return new Response(PARKED_HTML, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
