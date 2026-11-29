import { createFileRoute } from "@tanstack/react-router";

// Public forwarding page: https://seedinamerica.org/redirect/<code>
// Looks up the destination saved by the admin builder and sends the visitor there.

const SB_URL = "https://croiuvvyeyvtehcftxrf.supabase.co";
const SB_KEY = "sb_publishable_g3QsYAAcd97X4g3VKx43ow_U806nBzx";

export const Route = createFileRoute("/redirect/$code")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const code = params.code;
        if (!/^[a-z0-9]{6,32}$/i.test(code)) {
          return new Response("Link not found", { status: 404 });
        }

        const res = await fetch(`${SB_URL}/rest/v1/rpc/get_redirect_target`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SB_KEY,
            Authorization: `Bearer ${SB_KEY}`,
          },
          body: JSON.stringify({ p_code: code }),
        }).catch(() => null);

        const target = res && res.ok ? await res.json().catch(() => null) : null;
        if (!target || typeof target !== "string") {
          return new Response("Link not found", { status: 404 });
        }

        // Destinations saved without a scheme (e.g. google.com) get https:// added here,
        // at redirect time, so the builder never has to change what you typed.
        let dest = target.trim();
        if (!/^(https?:\/\/|mailto:)/i.test(dest)) dest = `https://${dest}`;

        return new Response(null, {
          status: 302,
          headers: { Location: dest, "Cache-Control": "no-store" },
        });
      },
    },
  },
  component: () => null,
});
