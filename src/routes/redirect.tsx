import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

// Public page: https://seedinamerica.org/redirect
// Sends the visitor to the destination set in the admin's "Redirect destination" section.
// Renders nothing — the page stays blank while the browser moves on.

const SB_URL = "https://croiuvvyeyvtehcftxrf.supabase.co";
const SB_KEY = "sb_publishable_g3QsYAAcd97X4g3VKx43ow_U806nBzx";

export const Route = createFileRoute("/redirect")({
  component: RedirectPage,
});

function RedirectPage() {
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`${SB_URL}/rest/v1/rpc/get_redirect_destination`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SB_KEY,
            Authorization: `Bearer ${SB_KEY}`,
          },
          body: "{}",
        });
        const target = res.ok ? await res.json() : null;
        if (!target || typeof target !== "string") return;

        // A destination saved without a scheme (e.g. google.com) gets https:// added here.
        let dest = target.trim();
        if (!/^(https?:\/\/|mailto:)/i.test(dest)) dest = `https://${dest}`;
        if (!cancelled) window.location.replace(dest);
      } catch {
        // Stay blank if the destination cannot be read.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
