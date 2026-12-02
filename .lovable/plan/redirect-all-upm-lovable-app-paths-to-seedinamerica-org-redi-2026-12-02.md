# Redirect all upm.lovable.app paths to seedinamerica.org/redirect

## What changes

1. **Update redirect target** in `src/lib/parked-domain.ts`: change `REDIRECT_TARGET_URL` from `https://seedinamerica.org` to `https://seedinamerica.org/redirect`.

2. **Server-side catch-all**: ensure the server interceptor in `src/server.ts` returns a 302 redirect for every path (`/anything/here`) when the hostname is not `seedin.site` or the Lovable preview host — so the browser never even loads HTML.

3. **Client-side fallback**: add the redirect guard to the `NotFoundComponent` in `__root.tsx` so if the server-side redirect is bypassed (e.g. client-side navigation), unrecognized routes still forward to `https://seedinamerica.org/redirect`.

## What stays the same

- Visitors on `seedin.site` see the full app as usual.
- The Lovable preview link continues working for development.
- The `/redirect` page on `seedinamerica.org` itself is unaffected.
