import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Loader2, Search, ShieldAlert, Users, Clock, Ban, FileText,
  LogOut, ChevronRight, ArrowLeft, Send, Bell, Upload, BookmarkPlus, Eye, EyeOff,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { listUsersBrief, sendNotification } from "@/lib/notifications.functions";
import { adminStats, listUsers, listAdminsWithTags, setAdminTag, getMyAdminCountry, setAdminCountry } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Member Records | Seedin Admin" },
    { name: "description", content: "Secure staff workspace for Seedin member records and account reviews." },
    { property: "og:title", content: "Member Records | Seedin Admin" },
    { property: "og:description", content: "Secure staff workspace for Seedin member records and account reviews." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminPage,
});

type UserRow = {
  id: string; full_name: string; email: string; phone: string;
  tier: number; tier_status: string; requested_tier: number | null;
  balance: number; profile_status: string; created_at: string; referral_code: string;
  country?: string;
};
type Brief = { id: string; full_name: string; email: string; tier: number; country?: string };

const COUNTRY_FLAGS: Record<string, string> = { US: "🇺🇸", CA: "🇨🇦", AU: "🇦🇺", DE: "🇩🇪" };
function countryFlag(code?: string | null) { return COUNTRY_FLAGS[code ?? "US"] ?? "🇺🇸"; }

const FILTER_COUNTRIES = [
  { code: "US", flag: "🇺🇸" },
  { code: "CA", flag: "🇨🇦" },
  { code: "AU", flag: "🇦🇺" },
  { code: "DE", flag: "🇩🇪" },
] as const;

// Sender domain is fixed to your registered domain. Only the part before the @ is editable.
const SEND_DOMAIN = "seedinamerica.org";
const LOCAL_PRESETS = ["info", "mail", "support", "hello", "noreply"] as const;
function isValidLocalPart(v: string) { return /^[a-z0-9][a-z0-9._+-]{0,63}$/i.test(v.trim()); }

const notificationTemplates = [
  {
    key: "upgrade_reminder",
    label: "Upgrade reminder",
    title: "Unlock your next Seedin benefits",
    link: "/update-tier-3",
    body: "You are very close to unlocking a stronger review path for your grant journey. Completing your next tier upgrade gives your application greater priority, faster document review, higher funding consideration, and access to additional member support.\n\nPlease sign in to your dashboard and complete the remaining upgrade steps so your account can continue moving forward without delay.",
  },
  {
    key: "account_change",
    label: "Account change",
    title: "Important update on your Seedin account",
    link: "/dashboard",
    body: "A change has been made to your Seedin account record. Please review your dashboard to confirm that your profile, contact information, balance, and application details are accurate.\n\nIf you did not request or expect this update, contact member support immediately so our team can review your account.",
  },
  {
    key: "application_update",
    label: "Application update",
    title: "Your grant application has a new update",
    link: "/apply-grant",
    body: "There is a new update connected to your grant application. Please sign in to your dashboard to review the latest status, any pending requirements, and the next action needed from you.\n\nResponding promptly helps our review team keep your application moving without unnecessary delays.",
  },
  {
    key: "payment_update",
    label: "Balance/payment",
    title: "Your Seedin balance has been updated",
    link: "/dashboard",
    body: "Your Seedin member balance or payment status has been updated. Please sign in to your dashboard to review the new details and confirm that everything appears correct.\n\nIf you have questions about this update, contact member support from your dashboard.",
  },
  {
    key: "security_notice",
    label: "Security notice",
    title: "Security notice for your Seedin account",
    link: "/dashboard",
    body: "We are sending this notice to help keep your Seedin account secure. Please review your account information, password, and recent activity from your dashboard.\n\nIf anything looks unfamiliar, contact member support immediately so we can protect your account.",
  },
] as const;

function AdminPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [appCounts, setAppCounts] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending_tier" | "terminated" | "pending_apps">("all");
  const [s, setS] = useState({ totalUsers: 0, pendingTierUpgrades: 0, terminated: 0, pendingApplications: 0 });
  const [authChecked, setAuthChecked] = useState(false);
  const [adminCountry, setAdminCountryState] = useState("US");
  const getStats = useServerFn(adminStats);
  const getUsers = useServerFn(listUsers);
  const fetchMyCountry = useServerFn(getMyAdminCountry);
  const updateMyCountry = useServerFn(setAdminCountry);

  useEffect(() => {
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { navigate({ to: "/signin" }); return; }
        const [stats, myCountry] = await Promise.all([getStats(), fetchMyCountry()]);
        setS(stats);
        setAdminCountryState(myCountry.country);
        setAuthChecked(true);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed to load admin");
        navigate({ to: "/dashboard" });
      }
    })();
  }, [navigate]);

  const refresh = async () => {
    setLoading(true);
    try {
      const status = filter === "pending_apps" ? undefined : filter === "all" ? undefined : filter;
      const result = await getUsers({ data: { search: search.trim() || undefined, status } });
      let rows = (result.users ?? []) as UserRow[];
      if (filter === "pending_apps") rows = rows.filter((row) => (result.pendingAppCounts[row.id] ?? 0) > 0);
      setUsers(rows);
      setAppCounts(result.appCounts ?? {});
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authChecked) return;
    const t = setTimeout(refresh, 250);
    return () => clearTimeout(t);
  }, [search, filter, authChecked]);
  const selectFilter = (f: "all" | "pending_tier" | "terminated" | "pending_apps") => {
    setFilter(f);
    setTimeout(() => document.getElementById("members-table")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };


  return (
    <div className="min-h-screen bg-gradient-to-b from-accent/40 via-background to-background pb-20">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              <ShieldAlert className="-mt-0.5 mr-1 inline h-3.5 w-3.5" /> Staff Admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={adminCountry}
              onChange={async (e) => {
                const c = e.target.value;
                setAdminCountryState(c);
                try {
                  await updateMyCountry({ data: { country: c } });
                  toast.success(`Switched to ${COUNTRY_FLAGS[c] ?? c} view`);
                  window.location.reload();
                } catch (err) {
                  toast.error("Failed to switch country");
                }
              }}
              className="rounded-full border border-input bg-background px-3 py-2 text-sm font-medium cursor-pointer hover:bg-accent"
            >
              {FILTER_COUNTRIES.map((fc) => (
                <option key={fc.code} value={fc.code}>{fc.flag} {fc.code}</option>
              ))}
            </select>
            <Link to="/dashboard" className="inline-flex items-center gap-1.5 rounded-full border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent">
              <ArrowLeft className="h-4 w-4" /> Dashboard
            </Link>
            <button
              onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/signin" }); }}
              className="inline-flex items-center gap-1.5 rounded-full border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 pt-10">
        <h1 className="font-display text-4xl font-semibold md:text-5xl">Member Records</h1>
        <p className="mt-2 text-muted-foreground">Manage signups, verify tier upgrades, review grant applications, and moderate accounts.</p>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={<Users className="h-5 w-5" />} label="Total members" value={s.totalUsers}
            active={filter === "all"} onClick={() => selectFilter("all")} />
          <Stat icon={<Clock className="h-5 w-5" />} label="Tier upgrades pending" value={s.pendingTierUpgrades} accent="gold"
            active={filter === "pending_tier"} onClick={() => selectFilter("pending_tier")} />
          <Stat icon={<FileText className="h-5 w-5" />} label="Applications pending" value={s.pendingApplications} accent="forest"
            active={filter === "pending_apps"} onClick={() => selectFilter("pending_apps")} />
          <Stat icon={<Ban className="h-5 w-5" />} label="Terminated" value={s.terminated} accent="danger"
            active={filter === "terminated"} onClick={() => selectFilter("terminated")} />
        </section>

        <AdminTagsPanel />

        <NotificationComposer />

        <section id="members-table" className="mt-8 scroll-mt-24 rounded-2xl border border-border bg-card shadow-card">
          <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone or referral code…"
                className="w-full rounded-lg border border-input bg-background py-2.5 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-forest/20"
              />
            </div>
            <div className="flex flex-wrap gap-1 rounded-lg border border-input bg-background p-1 text-xs">
              {(["all", "pending_tier", "pending_apps", "terminated"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`rounded-md px-3 py-1.5 font-medium capitalize ${filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  {f === "pending_tier" ? "Tier pending" : f === "pending_apps" ? "Apps pending" : f}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-forest" /></div>
            ) : users.length === 0 ? (
              <p className="py-16 text-center text-muted-foreground">No members match your filters.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left">Member</th>
                    <th className="px-4 py-3 text-left">Tier</th>
                    <th className="px-4 py-3 text-left">Balance</th>
                    <th className="px-4 py-3 text-left">Apps</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Joined</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} onClick={() => navigate({ to: "/admin/$userId", params: { userId: u.id } })}
                      className="cursor-pointer border-t border-border transition hover:bg-accent/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold"><span className="mr-1">{countryFlag(u.country)}</span>{u.full_name || "—"}</div>
                        <div className="text-xs text-muted-foreground">{u.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">Tier {u.tier}</div>
                        {u.tier_status === "pending" && u.requested_tier && (
                          <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-gold-foreground">
                            → T{u.requested_tier} pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">${Number(u.balance).toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3">{appCounts[u.id] ?? 0}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${u.profile_status === "terminated" ? "bg-destructive/15 text-destructive" : "bg-forest/15 text-forest"}`}>
                          {u.profile_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground"><ChevronRight className="inline h-4 w-4" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function Stat({ icon, label, value, accent, onClick, active }: { icon: React.ReactNode; label: string; value: number; accent?: "gold" | "forest" | "danger"; onClick?: () => void; active?: boolean }) {
  const colors = accent === "gold" ? "from-gold/15 to-gold/0 border-gold/30"
    : accent === "forest" ? "from-forest/15 to-forest/0 border-forest/30"
    : accent === "danger" ? "from-destructive/15 to-destructive/0 border-destructive/30"
    : "from-primary/10 to-transparent border-border";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-2xl border bg-gradient-to-br p-5 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-lg ${colors} ${active ? "ring-2 ring-primary/40" : ""}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className="mt-3 font-display text-3xl font-semibold text-foreground">{value}</p>
    </button>
  );
}


function NotificationComposer() {
  const doSend = useServerFn(sendNotification);
  const [allUsers, setAllUsers] = useState<Brief[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("/dashboard");
  const [templateKey, setTemplateKey] = useState<(typeof notificationTemplates)[number]["key"] | "custom">("custom");
  const [toAll, setToAll] = useState(false);
  const [countryFilter, setCountryFilter] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [manualEmailText, setManualEmailText] = useState("");
  const [manualPhoneText, setManualPhoneText] = useState("");
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState<Array<{ key: string; label: string; title: string; body: string; link: string }>>(() => {
    try { return JSON.parse(localStorage.getItem("seedin_notif_templates") ?? "[]"); } catch { return []; }
  });

  // ── HTML email mode (new) ──
  // "standard" = exactly the previous behaviour. "html" = the pasted HTML is sent as the email body.
  const [emailMode, setEmailMode] = useState<"standard" | "html">("standard");
  const [htmlFromName, setHtmlFromName] = useState("Seedin America");
  const [htmlLocalPart, setHtmlLocalPart] = useState<string>("info");
  const [htmlCustomLocal, setHtmlCustomLocal] = useState(false);
  const [htmlBody, setHtmlBody] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [htmlSubject, setHtmlSubject] = useState("");

  const saveAsTemplate = () => {
    if (!title.trim() || !body.trim()) { toast.error("Enter a title and message first"); return; }
    const key = `custom_${Date.now()}`;
    const label = title.trim().slice(0, 30);
    const next = [...savedTemplates, { key, label, title: title.trim(), body: body.trim(), link: link.trim() || "/dashboard" }];
    setSavedTemplates(next);
    try { localStorage.setItem("seedin_notif_templates", JSON.stringify(next)); } catch { /* ignore */ }
    toast.success("Template saved");
  };

  const deleteSavedTemplate = (key: string) => {
    const next = savedTemplates.filter((t) => t.key !== key);
    setSavedTemplates(next);
    try { localStorage.setItem("seedin_notif_templates", JSON.stringify(next)); } catch { /* ignore */ }
  };

  const loadBrief = useServerFn(listUsersBrief);
  useEffect(() => {
    loadBrief().then((r) => setAllUsers((r.users ?? []) as Brief[])).catch(() => setAllUsers([]));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (q && !u.full_name?.toLowerCase().includes(q) && !u.email?.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allUsers, search]);

  // Users that match the country filter (for broadcast)
  const broadcastTargets = useMemo(() => {
    if (countryFilter.size === 0) return allUsers;
    return allUsers.filter((u) => countryFilter.has(u.country ?? "US"));
  }, [allUsers, countryFilter]);

  const toggle = (id: string) => setSelected((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const manualEmails = useMemo(() => extractEmails(manualEmailText), [manualEmailText]);
  const manualPhones = useMemo(() => extractPhones(manualPhoneText), [manualPhoneText]);
  // Phone numbers are SMS only, so they don't apply in HTML mode.
  const phoneCount = emailMode === "html" ? 0 : manualPhones.length;

  const htmlFromAddress = `${htmlLocalPart.trim().toLowerCase()}@${SEND_DOMAIN}`;

  const applyTemplate = (template: (typeof notificationTemplates)[number]) => {
    setTemplateKey(template.key);
    setTitle(template.title);
    setBody(template.body);
    setLink(template.link);
  };

  const handleSend = async () => {
    const isHtml = emailMode === "html";
    const sendTitle = isHtml ? htmlSubject.trim() : title.trim();
    // In-app and SMS text for HTML mode is taken from the HTML itself, so it stays in sync with it.
    const sendBody = isHtml ? stripHtmlToText(htmlBody).slice(0, 1800) : body.trim();
    const sendLink = isHtml ? "/dashboard" : (link.trim() || "/dashboard");
    if (!sendTitle || !sendBody) {
      toast.error(isHtml ? "Enter an email subject and paste your HTML" : "Title and message are required");
      return;
    }
    if (!toAll && selected.size === 0 && manualEmails.length === 0 && phoneCount === 0) {
      toast.error("Pick at least one member or enter at least one email or phone recipient"); return;
    }
    if (emailMode === "html") {
      if (!htmlFromName.trim()) { toast.error("Enter a from name"); return; }
      if (!isValidLocalPart(htmlLocalPart)) { toast.error("The part before @ can only use letters, numbers, dots, dashes, underscores or +"); return; }
      if (!htmlBody.trim()) { toast.error("Paste your HTML email code first"); return; }
    }
    setSending(true);
    // When "Send to everyone" is checked with country filters, resolve IDs client-side
    const resolvedToAll = toAll && countryFilter.size === 0;
    const resolvedUserIds = toAll
      ? (countryFilter.size > 0 ? broadcastTargets.map((u) => u.id) : undefined)
      : Array.from(selected);
    try {
      // Standard payload: identical to before. The emailHtml key is only added in HTML mode.
      const payload: Record<string, unknown> = {
        title: sendTitle,
        body: sendBody,
        link: sendLink,
        templateKey,
        toAll: resolvedToAll,
        userIds: resolvedToAll ? undefined : resolvedUserIds,
        manualEmails,
        manualPhones: emailMode === "html" ? [] : manualPhones,
      };
      if (emailMode === "html") {
        payload.emailHtml = {
          fromName: htmlFromName.trim(),
          fromAddress: htmlFromAddress,
          subject: htmlSubject.trim(),
          // Editor-only markers are removed so they never reach the recipient's email.
          html: htmlBody.replace(/<!-- seedin-link-button:(start|end) -->/g, ""),
        };
      }
      const res = await doSend({ data: payload as Parameters<typeof doSend>[0]["data"] });
      const emailFailures = res.emailFailures?.length ?? 0;
      const smsFailures = res.smsFailures?.length ?? 0;
      const parts = [
        `${res.emailed} email${res.emailed === 1 ? "" : "s"}${emailMode === "html" ? " (HTML)" : ""}`,
        `${res.smsSent ?? 0} SMS`,
      ];
      if (emailFailures + smsFailures > 0) {
        toast.warning(`Sent • ${parts.join(" • ")} • ${emailFailures} email issue${emailFailures === 1 ? "" : "s"} • ${smsFailures} SMS issue${smsFailures === 1 ? "" : "s"}`);
      } else {
        toast.success(`Sent to ${res.recipients} member${res.recipients === 1 ? "" : "s"} • ${parts.join(" • ")} delivered`);
      }
      setTitle(""); setBody(""); setTemplateKey("custom"); setSelected(new Set()); setManualEmailText(""); setManualPhoneText("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to send");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mt-10 rounded-2xl border border-border bg-card shadow-card">
      <div className="flex items-center gap-2 border-b border-border px-5 py-4">
        <Bell className="h-4 w-4 text-forest" />
        <h2 className="text-base font-semibold">Send Notification</h2>
        <span className="ml-auto text-xs text-muted-foreground">In-app • Push • Email</span>
      </div>
      <div className="grid gap-5 p-5 lg:grid-cols-2">
        <div className="space-y-3">
          {/* Email format switch */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email format</label>
            <div className="inline-flex rounded-lg border border-input bg-background p-1 text-xs">
              {(["standard", "html"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setEmailMode(m)}
                  className={`rounded-md px-3 py-1.5 font-semibold ${emailMode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {m === "standard" ? "Standard" : "HTML email"}
                </button>
              ))}
            </div>
          </div>

          {emailMode === "standard" && (
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Prepared templates</label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {notificationTemplates.map((template) => (
                  <button
                    key={template.key}
                    type="button"
                    onClick={() => applyTemplate(template)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${templateKey === template.key ? "border-forest bg-forest/10 text-forest" : "border-input bg-background text-foreground hover:bg-accent"}`}
                  >
                    {template.label}
                  </button>
                ))}
                {savedTemplates.map((t) => (
                  <div key={t.key} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => { setTemplateKey("custom"); setTitle(t.title); setBody(t.body); setLink(t.link); }}
                      className="flex-1 rounded-lg border border-dashed border-gold/60 bg-gold/5 px-3 py-2 text-left text-xs font-semibold text-gold-foreground transition hover:bg-gold/10"
                    >
                      ⭐ {t.label}
                    </button>
                    <button type="button" onClick={() => deleteSavedTemplate(t.key)} className="rounded-md border border-input px-2 py-2 text-xs text-muted-foreground hover:text-destructive" title="Delete">×</button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {emailMode === "standard" && (<>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Title</label>
            <input value={title} onChange={(e) => { setTitle(e.target.value); if (templateKey !== "custom") setTemplateKey("custom"); }} maxLength={120}
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-forest/20"
              placeholder="Grant application update" />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{emailMode === "html" ? "Plain-text message (in-app & SMS)" : "Message"}</label>
              {emailMode === "standard" && (
                <button
                  type="button"
                  onClick={saveAsTemplate}
                  className="inline-flex items-center gap-1 rounded-md border border-gold/50 bg-gold/10 px-2 py-1 text-xs font-semibold text-gold-foreground hover:bg-gold/20"
                  title="Save current title + message as a template"
                >
                  <BookmarkPlus className="h-3 w-3" /> Save as template
                </button>
              )}
            </div>
            <textarea value={body} onChange={(e) => { setBody(e.target.value); if (templateKey !== "custom") setTemplateKey("custom"); }} maxLength={1800} rows={8}
              className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-forest/20"
              placeholder="Hi! Your tier upgrade is approved…" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Link (optional)</label>
            <input value={link} onChange={(e) => setLink(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-forest/20"
              placeholder="/dashboard" />
          </div>
          </>)}

          {/* HTML email builder — only visible in HTML mode */}
          {emailMode === "html" && (
            <div className="space-y-3 rounded-lg border border-gold/40 bg-gold/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-foreground">HTML email settings</p>

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">Email subject</label>
                <input value={htmlSubject} onChange={(e) => setHtmlSubject(e.target.value)} maxLength={120}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-forest/20"
                  placeholder="Subject line for this HTML email" />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">From name</label>
                <input value={htmlFromName} onChange={(e) => setHtmlFromName(e.target.value)} maxLength={80}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-forest/20"
                  placeholder="Seedin America" />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">From email</label>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={htmlCustomLocal ? "__custom" : htmlLocalPart}
                    onChange={(e) => {
                      if (e.target.value === "__custom") { setHtmlCustomLocal(true); setHtmlLocalPart(""); }
                      else { setHtmlCustomLocal(false); setHtmlLocalPart(e.target.value); }
                    }}
                    className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                  >
                    {LOCAL_PRESETS.map((p) => <option key={p} value={p}>{p}</option>)}
                    <option value="__custom">Custom…</option>
                  </select>
                  {htmlCustomLocal && (
                    <input value={htmlLocalPart} onChange={(e) => setHtmlLocalPart(e.target.value)} maxLength={64}
                      className="w-32 rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-forest/20"
                      placeholder="name" />
                  )}
                  <span className="text-sm text-muted-foreground">@{SEND_DOMAIN}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Sends from <strong>{htmlFromName.trim() || "—"} &lt;{htmlFromAddress}&gt;</strong></p>
              </div>

              <LinkButtonBuilder html={htmlBody} onChange={setHtmlBody} />

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-muted-foreground">HTML code</label>
                  <button
                    type="button"
                    onClick={() => setShowPreview((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-md border border-input bg-card px-2.5 py-1 text-xs font-semibold text-forest hover:bg-accent"
                  >
                    {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showPreview ? "Hide preview" : "Preview"}
                  </button>
                </div>
                <textarea
                  value={htmlBody}
                  onChange={(e) => setHtmlBody(e.target.value)}
                  rows={12}
                  spellCheck={false}
                  placeholder={"Paste your full HTML email here, e.g.\n<!DOCTYPE html>\n<html>...</html>"}
                  className="w-full resize-y rounded-md border border-input bg-card px-3 py-2 font-mono text-xs outline-none focus:ring-2 focus:ring-forest/20"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  This HTML is sent instead of the standard email. In-app notifications and SMS still use the plain-text message above.
                </p>
              </div>

              {showPreview && (
                <div className="overflow-hidden rounded-md border border-border bg-white">
                  <div className="border-b border-border bg-muted/40 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Preview — Subject: {htmlSubject.trim() || "(no subject)"}
                  </div>
                  {htmlBody.trim() ? (
                    <iframe
                      title="Email preview"
                      srcDoc={htmlBody}
                      sandbox=""
                      className="h-[480px] w-full bg-white"
                    />
                  ) : (
                    <p className="px-4 py-10 text-center text-sm text-muted-foreground">Paste HTML above to see the preview.</p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className={`rounded-lg border p-3 ${toAll ? "border-forest bg-forest/5" : "border-border"}`}>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={toAll} onChange={(e) => { setToAll(e.target.checked); if (!e.target.checked) setCountryFilter(new Set()); }} className="h-4 w-4 accent-forest" />
              <strong>Send to everyone</strong>
              <span className="ml-auto text-xs text-muted-foreground">
                {countryFilter.size > 0 ? `${broadcastTargets.length} of ${allUsers.length} members` : `${allUsers.length} members`}
              </span>
            </label>
            {toAll && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {FILTER_COUNTRIES.map(({ code, flag }) => {
                  const active = countryFilter.has(code);
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setCountryFilter((prev) => { const n = new Set(prev); active ? n.delete(code) : n.add(code); return n; })}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${active ? "border-forest bg-forest text-forest-foreground" : "border-input bg-background hover:bg-accent"}`}
                    >
                      {flag} {code}
                    </button>
                  );
                })}
                {countryFilter.size > 0 && (
                  <button type="button" onClick={() => setCountryFilter(new Set())} className="text-xs text-muted-foreground hover:text-foreground">
                    All countries
                  </button>
                )}
              </div>
            )}
          </div>
          <button onClick={handleSend} disabled={sending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-forest px-4 py-3 text-sm font-semibold text-forest-foreground disabled:opacity-60">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {sending ? "Sending…" : toAll
              ? `Send${emailMode === "html" ? " HTML email" : ""} to ${countryFilter.size > 0 ? `${broadcastTargets.length} members` : "all members"}${manualEmails.length ? ` + ${manualEmails.length} email${manualEmails.length === 1 ? "" : "s"}` : ""}${phoneCount ? ` + ${phoneCount} SMS` : ""}`
              : `Send${emailMode === "html" ? " HTML email" : ""} to ${selected.size + manualEmails.length + phoneCount} recipient${selected.size + manualEmails.length + phoneCount === 1 ? "" : "s"}`}
          </button>
        </div>
        <div className={`flex flex-col rounded-lg border border-border ${toAll ? "opacity-50" : ""}`}>
          <div className="flex items-center justify-between border-b border-border p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recipients</p>
            <div className="flex items-center gap-2">
              <button disabled={toAll} onClick={() => setSelected(new Set(filtered.map((u) => u.id)))} className="text-xs text-forest hover:underline disabled:opacity-50">Select all</button>
              <button disabled={toAll} onClick={() => setSelected(new Set())} className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-50">Clear</button>
            </div>
          </div>
          <div className="border-b border-border p-2">
            <input disabled={toAll} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search members…"
              className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm outline-none disabled:cursor-not-allowed" />
          </div>
          <div className="max-h-72 overflow-y-auto">
            {filtered.map((u) => (
              <label key={u.id} className={`flex cursor-pointer items-center gap-2 border-b border-border/60 px-3 py-2 text-sm hover:bg-accent/40 ${toAll ? "pointer-events-none" : ""}`}>
                <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggle(u.id)} disabled={toAll} className="h-4 w-4 accent-forest" />
                <div className="flex-1">
                  <div className="font-medium"><span className="mr-1">{countryFlag(u.country)}</span>{u.full_name || "—"}</div>
                  <div className="text-xs text-muted-foreground">{u.email}</div>
                </div>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">T{u.tier}</span>
              </label>
            ))}
            {filtered.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted-foreground">No members.</p>}
          </div>
          <div className="border-t border-border bg-background/60 p-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email-only recipients</p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-card px-2.5 py-1.5 text-xs font-semibold text-forest hover:bg-accent">
                <Upload className="h-3.5 w-3.5" /> Upload file
                <input
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const text = await file.text();
                    const next = [manualEmailText, text].filter(Boolean).join("\n");
                    setManualEmailText(next);
                    toast.success(`${extractEmails(text).length} email${extractEmails(text).length === 1 ? "" : "s"} found in file`);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>
            <textarea
              value={manualEmailText}
              onChange={(e) => setManualEmailText(e.target.value)}
              rows={4}
              placeholder="Type or paste email addresses separated by commas, spaces, or new lines. These receive email only — no in-app notification."
              className="w-full resize-none rounded-md border border-input bg-card px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-forest/20"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              {manualEmails.length} valid email{manualEmails.length === 1 ? "" : "s"} ready. Manual addresses are email-only and do not create in-app notifications.
            </p>
          </div>
          {emailMode === "standard" && (
          <div className="border-t border-border bg-background/60 p-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">SMS-only recipients (phone numbers)</p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-card px-2.5 py-1.5 text-xs font-semibold text-forest hover:bg-accent">
                <Upload className="h-3.5 w-3.5" /> Upload file
                <input
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const text = await file.text();
                    const next = [manualPhoneText, text].filter(Boolean).join("\n");
                    setManualPhoneText(next);
                    toast.success(`${extractPhones(text).length} phone number${extractPhones(text).length === 1 ? "" : "s"} found in file`);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>
            <textarea
              value={manualPhoneText}
              onChange={(e) => setManualPhoneText(e.target.value)}
              rows={4}
              placeholder="Type or paste phone numbers separated by commas, spaces, or new lines. Use E.164 format (e.g. +15551234567). 10-digit US numbers get +1 automatically. SMS only — no in-app notification."
              className="w-full resize-none rounded-md border border-input bg-card px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-forest/20"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              {manualPhones.length} valid number{manualPhones.length === 1 ? "" : "s"} ready. SMS delivery requires a linked Twilio connection.
            </p>
          </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ── Link button block ─────────────────────────────────────────────────────
const BLOCK_START = "<!-- seedin-link-button:start -->";
const BLOCK_END = "<!-- seedin-link-button:end -->";
const BLOCK_RE = /<!-- seedin-link-button:start -->[\s\S]*?<!-- seedin-link-button:end -->/;
const BUTTON_ANCHOR_RE = /<a\b[^>]*\bhref\s*=\s*["'][^"']*["'][^>]*>[\s\S]*?<\/a>/i;

function escHtml(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function buildButtonAnchor({ label, url }: { label: string; url: string }): string {
  return `<a href="${escHtml(url || "#")}" style="display:inline-block;min-width:240px;padding:18px 36px;border:2px solid #333333;border-radius:10px;background:#ffffff;color:#333333;font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:bold;line-height:1.2;text-align:center;text-decoration:none;">${escHtml(label)}</a>`;
}

// Full block: grey panel, centred button, caption. Marked so it can be replaced later.
function buildLinkButtonBlock({ label, url, caption }: { label: string; url: string; caption: string }): string {
  return [
    BLOCK_START,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8f8f8;border-radius:12px;">`,
    `  <tr><td align="center" style="padding:32px 24px 28px;">`,
    `    ${buildButtonAnchor({ label, url })}`,
    caption
      ? `    <p style="margin:20px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#777777;text-align:center;">${escHtml(caption)}</p>`
      : "",
    `  </td></tr>`,
    `</table>`,
    BLOCK_END,
  ].filter(Boolean).join("\n");
}

type ButtonTarget = "block" | "link" | "none";
function findButtonTarget(html: string): ButtonTarget {
  if (BLOCK_RE.test(html)) return "block";
  if (BUTTON_ANCHOR_RE.test(html)) return "link";
  return "none";
}

function makeRedirectCode(): string {
  const chars = "abcdefghijkmnopqrstuvwxyz23456789";
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function LinkButtonBuilder({ html, onChange }: { html: string; onChange: (next: string) => void }) {
  const [label, setLabel] = useState("Review Contract");
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("These files include contract terms and confidential details provided for your review.");
  const [useTracking, setUseTracking] = useState(true);
  const [saving, setSaving] = useState(false);

  // The link is used exactly as typed. Nothing is added to it here.
  const trimmedUrl = url.trim();
  const urlOk = Boolean(trimmedUrl) && !/\s/.test(trimmedUrl);
  const cleanLabel = label.trim();
  const cleanCaption = caption.trim();
  const valid = Boolean(cleanLabel) && urlOk;
  const target = findButtonTarget(html);

  const previewHref = useTracking ? "https://seedinamerica.org/redirect/preview" : trimmedUrl;
  const previewBlock = buildLinkButtonBlock({ label: cleanLabel, url: previewHref, caption: cleanCaption });
  const previewDoc = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:16px;background:#ffffff;">${previewBlock}</body></html>`;

  // Saves the destination and returns the address the email should use.
  const resolveHref = async (): Promise<string> => {
    if (!useTracking) return trimmedUrl;
    const code = makeRedirectCode();
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("redirect_links")
      .insert({ code, target_url: trimmedUrl, created_by: user?.id ?? null });
    if (error) throw new Error(error.message);
    return `https://seedinamerica.org/redirect/${code}`;
  };

  const run = async (mode: "insert" | "replace") => {
    setSaving(true);
    try {
      const href = await resolveHref();
      const block = buildLinkButtonBlock({ label: cleanLabel, url: href, caption: cleanCaption });
      if (mode === "insert") {
        onChange(html.trim() ? `${html}\n\n${block}` : block);
        toast.success("Button block added to the HTML");
      } else if (target === "block") {
        onChange(html.replace(BLOCK_RE, block));
        toast.success("Button block replaced");
      } else if (target === "link") {
        // Unmarked HTML: only the link's address, text and button style change. The layout around it stays.
        onChange(html.replace(BUTTON_ANCHOR_RE, buildButtonAnchor({ label: cleanLabel, url: href })));
        toast.success("Existing link replaced");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create the link");
    } finally {
      setSaving(false);
    }
  };

  const status =
    target === "block" ? "The HTML has a button block from this tool. Replacing it updates the whole block (button, panel and caption)."
    : target === "link" ? "The HTML has an existing link. Replacing it changes the link's address, text and button style. The layout around it stays the same."
    : "No existing button was found in the HTML.";

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Link button block</p>

      <div>
        <label className="mb-1 block text-xs font-semibold text-muted-foreground">Button name</label>
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60}
          className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-forest/20"
          placeholder="Review Contract" />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-muted-foreground">Link</label>
        <input value={url} onChange={(e) => setUrl(e.target.value)}
          className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-forest/20"
          placeholder="google.com or https://..." />
      </div>

      <label className="flex items-start gap-2 text-xs text-muted-foreground">
        <input type="checkbox" checked={useTracking} onChange={(e) => setUseTracking(e.target.checked)} className="mt-0.5 h-4 w-4 accent-forest" />
        <span>Send the button through seedinamerica.org/redirect, which forwards to the link above. Recommended.</span>
      </label>

      <div>
        <label className="mb-1 block text-xs font-semibold text-muted-foreground">Caption under the button</label>
        <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200}
          className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-forest/20"
          placeholder="Optional text shown under the button" />
      </div>

      <div>
        <p className="mb-1 text-xs font-semibold text-muted-foreground">Preview</p>
        <div className="overflow-hidden rounded-md border border-border bg-white">
          <iframe title="Link button preview" srcDoc={previewDoc} sandbox="" className="h-[230px] w-full bg-white" />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{status}</p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={!valid || saving}
          onClick={() => run("insert")}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-forest bg-card px-4 py-2.5 text-sm font-semibold text-forest hover:bg-accent disabled:opacity-50"
        >
          {saving ? "Saving…" : "Insert as new button"}
        </button>
        <button
          type="button"
          disabled={!valid || saving || target === "none"}
          onClick={() => run("replace")}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-forest px-4 py-2.5 text-sm font-semibold text-forest-foreground disabled:opacity-50"
        >
          {saving ? "Saving…" : "Replace existing button"}
        </button>
      </div>
    </div>
  );
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractEmails(input: string): string[] {
  return Array.from(
    new Set(
      (input.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [])
        .map((email) => email.trim().toLowerCase()),
    ),
  );
}

function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/[^\d]/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  if (hasPlus) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  return `+${digits}`;
}

function extractPhones(input: string): string[] {
  const parts = input.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const out = new Set<string>();
  for (const p of parts) {
    const n = normalizePhone(p);
    if (n) out.add(n);
  }
  return Array.from(out);
}

type AdminRow = {
  userId: string; tag: string | null; fullName: string; email: string;
  isPermanent: boolean; assignedCount: number;
};

function AdminTagsPanel() {
  const loadAdmins = useServerFn(listAdminsWithTags);
  const saveTag = useServerFn(setAdminTag);
  const [data, setData] = useState<{ admins: AdminRow[]; callerIsPermanent: boolean } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draftTag, setDraftTag] = useState("");

  const refresh = () => loadAdmins()
    .then((r) => setData({ admins: (r.admins ?? []) as AdminRow[], callerIsPermanent: r.callerIsPermanent }))
    .catch(() => setData(null));

  useEffect(() => { refresh(); }, []);

  if (!data || !data.callerIsPermanent) return null;

  return (
    <section className="mt-8 rounded-2xl border border-border bg-card shadow-card">
      <div className="flex items-center gap-2 border-b border-border px-5 py-4">
        <ShieldAlert className="h-4 w-4 text-forest" />
        <h2 className="text-base font-semibold">Admin Tags & Member Assignment</h2>
        <span className="ml-auto text-xs text-muted-foreground">
          Only you (main admin) can edit these. Sub-admins see only members with their tag.
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Admin</th>
              <th className="px-4 py-3 text-left">Tag</th>
              <th className="px-4 py-3 text-left">Members assigned</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {data.admins.map((a) => (
              <tr key={a.userId} className="border-t border-border">
                <td className="px-4 py-3">
                  <div className="font-semibold">{a.fullName}{a.isPermanent && " · Main"}</div>
                  <div className="text-xs text-muted-foreground">{a.email}</div>
                </td>
                <td className="px-4 py-3">
                  {editing === a.userId ? (
                    <input autoFocus value={draftTag} onChange={(e) => setDraftTag(e.target.value.toUpperCase())}
                      maxLength={4}
                      className="w-20 rounded-md border border-input bg-background px-2 py-1 text-sm uppercase tracking-widest" />
                  ) : (
                    <span className="rounded-full bg-gold/20 px-2.5 py-1 font-mono text-xs font-bold tracking-widest text-gold-foreground">
                      {a.isPermanent ? "ALL" : (a.tag || "—")}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{a.isPermanent ? "all members" : a.assignedCount}</td>
                <td className="px-4 py-3 text-right">
                  {a.isPermanent ? (
                    <span className="text-xs text-muted-foreground">Not editable</span>
                  ) : editing === a.userId ? (
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={async () => {
                          try {
                            await saveTag({ data: { adminUserId: a.userId, tag: draftTag } });
                            toast.success(`Tag set to ${draftTag}`);
                            setEditing(null);
                            await refresh();
                          } catch (e) {
                            toast.error(e instanceof Error ? e.message : "Failed to set tag");
                          }
                        }}
                        className="rounded-md bg-forest px-3 py-1 text-xs font-semibold text-forest-foreground"
                      >Save</button>
                      <button onClick={() => setEditing(null)} className="rounded-md border border-input bg-background px-3 py-1 text-xs">Cancel</button>
                    </div>
                  ) : (
                    <button onClick={() => { setEditing(a.userId); setDraftTag(a.tag ?? ""); }}
                      className="rounded-md border border-input bg-background px-3 py-1 text-xs font-medium hover:bg-accent">
                      Edit tag
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {data.admins.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-sm text-muted-foreground">No admins yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
        To assign a member to an admin, open the member's page and use the "Assigned admin" selector.
      </div>
    </section>
  );
}
