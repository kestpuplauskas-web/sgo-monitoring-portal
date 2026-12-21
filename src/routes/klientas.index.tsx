import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CheckCircle2, LifeBuoy, LogOut, Mail, Phone, ShieldCheck, Wrench } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { authRedirectOrigin, publicSiteHref } from "@/lib/hosts";
import { clientHeadline, formatPower, isAlarmOpen, type PlantTone } from "@/lib/plants";
import { AlarmList, PlantMetrics, ProductionChart, type Plant } from "@/components/plants/plant-view";
import { AuthShell } from "@/components/admin/AuthShell";
import { ltDate } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type PortalSearch = { e?: string };

export const Route = createFileRoute("/klientas/")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): PortalSearch => {
    const e = search["e"];
    return typeof e === "string" && e ? { e } : {};
  },
  head: () => ({ meta: [
    { title: "Mano elektrinė | SGO klientų savitarna" },
    { name: "description", content: "Prisijunkite ir matykite savo saulės elektrinės būseną, gamybą ir sutrikimus." },
    { property: "og:title", content: "Mano elektrinė | SGO klientų savitarna" },
    { property: "og:description", content: "Savo saulės elektrinės būsena, gamyba ir priežiūra vienoje vietoje." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: ClientPortalPage,
});

type Profile = {
  name: string; email: string; phone: string; city: string; plan: string;
  partner: { company: string; contact_name: string; phone: string; email: string; city: string } | null;
};

const SGO_PHONE = "+370 606 06222";

function ClientPortalPage() {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => { if (active) setUserId(data.user?.id ?? null); });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => { if (active) setUserId(session?.user.id ?? null); });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  if (userId === undefined) return <main className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground" role="status">Kraunama…</main>;
  if (userId === null) return <LoginForm />;
  return <Portal userId={userId} />;
}

function LoginForm() {
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(""); setInfo(""); setBusy(true);
    try {
      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) setError("Neteisingas el. paštas arba slaptažodis. Patikrinkite ir bandykite dar kartą.");
      } else {
        await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${authRedirectOrigin()}/klientas/slaptazodis` });
        setInfo("Jei toks klientas yra, išsiuntėme nuorodą naujam slaptažodžiui. Patikrinkite el. paštą.");
      }
    } catch {
      setError("Nepavyko prisijungti. Patikrinkite interneto ryšį ir bandykite dar kartą.");
    } finally { setBusy(false); }
  }

  return (
    <AuthShell
      title={mode === "login" ? "Mano elektrinė" : "Pamiršote slaptažodį?"}
      subtitle={mode === "login" ? "Prisijunkite ir matykite, kaip dirba jūsų saulės elektrinė." : "Įveskite el. paštą – atsiųsime nuorodą naujam slaptažodžiui."}
    >
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <div className="grid gap-2">
          <Label htmlFor="cl-email">El. paštas</Label>
          <Input id="cl-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {mode === "login" ? (
          <div className="grid gap-2">
            <Label htmlFor="cl-password">Slaptažodis</Label>
            <Input id="cl-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        ) : null}
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        {info ? <p className="text-sm text-primary" role="status">{info}</p> : null}
        <Button type="submit" disabled={busy || !email || (mode === "login" && !password)} className="h-11 rounded-full font-semibold">
          {busy ? "Palaukite…" : mode === "login" ? "Prisijungti" : "Siųsti nuorodą"}
        </Button>
      </form>
      <div className="mt-5 grid gap-3 text-center text-sm">
        <button type="button" className="min-h-11 text-muted-foreground hover:text-foreground" onClick={() => { setMode(mode === "login" ? "forgot" : "login"); setError(""); setInfo(""); }}>
          {mode === "login" ? "Pamiršote slaptažodį?" : "Grįžti į prisijungimą"}
        </button>
        <p className="text-xs text-muted-foreground">Prisijungimą suteikia SGO. Neturite jo? Skambinkite <a className="text-primary underline" href="tel:+37060606222">{SGO_PHONE}</a>.</p>
      </div>
    </AuthShell>
  );
}

const BANNER: Record<PlantTone, string> = {
  ok: "border-primary/40 bg-primary/10",
  idle: "border-border bg-card",
  warn: "border-warning/50 bg-warning/10",
  bad: "border-destructive/50 bg-destructive/10",
};
const DOT: Record<PlantTone, string> = { ok: "bg-primary", idle: "bg-muted-foreground", warn: "bg-warning", bad: "bg-destructive" };

function Portal({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { e: selectedId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [helpOpen, setHelpOpen] = useState(false);

  const profile = useQuery({
    queryKey: ["client-portal", "profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("client_portal_profile");
      if (error) throw error;
      return (data as Profile | null) ?? null;
    },
  });
  const plants = useQuery({
    queryKey: ["client-portal", "plants", userId],
    enabled: !!profile.data,
    refetchInterval: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("plants").select("*").order("name");
      if (error) throw error;
      return data as Plant[];
    },
  });
  const list = plants.data ?? [];
  const plant = list.find((p) => p.id === selectedId) ?? list[0] ?? null;
  const openAlarms = useQuery({
    queryKey: ["client-portal", "open-alarms", plant?.id],
    enabled: !!plant,
    queryFn: async () => {
      const { data, error } = await supabase.from("plant_alarms").select("status").eq("plant_id", plant!.id).limit(200);
      if (error) throw error;
      return data.filter((a) => isAlarmOpen(a.status)).length;
    },
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
  }

  const header = (
    <header className="border-b border-border bg-sidebar">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
        <a href={publicSiteHref()} className="flex min-w-0 items-center gap-2" aria-label="SGO svetainė">
          <img src="/assets/sgo-logo-mark.webp" alt="" className="h-8 w-8 shrink-0" />
          <img src="/assets/sgo-logo-sgo.webp" alt="SGO" className="h-6 w-auto" />
          <span className="ml-2 truncate border-l border-border pl-3 text-xs text-muted-foreground">Mano elektrinė</span>
        </a>
        <Button variant="outline" onClick={signOut} className="h-11 rounded-full"><LogOut className="h-4 w-4" aria-hidden="true" /> Atsijungti</Button>
      </div>
    </header>
  );

  if (profile.isLoading) return <div className="admin-panel min-h-dvh bg-background">{header}<div className="mx-auto grid max-w-5xl gap-3 px-4 py-8 sm:px-6"><Skeleton className="h-24 w-full" /><Skeleton className="h-40 w-full" /></div></div>;
  if (profile.isError) {
    return <div className="admin-panel min-h-dvh bg-background">{header}<div className="mx-auto max-w-xl px-4 py-16 text-center">
      <p className="font-display text-xl font-bold">Nepavyko įkelti duomenų</p>
      <p className="mt-2 text-sm text-muted-foreground">Patikrinkite interneto ryšį ir bandykite dar kartą.</p>
      <Button className="mt-4" onClick={() => profile.refetch()}>Bandyti dar kartą</Button>
    </div></div>;
  }
  if (!profile.data) {
    return <div className="admin-panel min-h-dvh bg-background">{header}<div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-display text-2xl font-extrabold">Ši paskyra nesusieta su elektrine</h1>
      <p className="mt-2 text-sm text-muted-foreground">Prisijungėte ne kliento paskyra. Jei esate SGO klientas, parašykite <a className="text-primary underline" href="mailto:info@sgo.lt">info@sgo.lt</a> arba skambinkite <a className="text-primary underline" href="tel:+37060606222">{SGO_PHONE}</a> – suteiksime prieigą.</p>
    </div></div>;
  }

  const me = profile.data;
  const headline = plant ? clientHeadline(plant.status, openAlarms.data ?? 0) : null;

  return (
    <div className="admin-panel min-h-dvh bg-background">
      {header}
      <main className="mx-auto grid max-w-5xl gap-5 px-4 py-6 sm:px-6 sm:py-8">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">Klientų savitarna</p>
          <h1 className="mt-1 break-words font-display text-2xl font-extrabold sm:text-3xl">Sveiki, {me.name}</h1>
        </div>

        {plants.isLoading ? <Skeleton className="h-40 w-full" /> : plants.isError ? (
          <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm">Nepavyko įkelti elektrinės duomenų. Atnaujinkite puslapį.</p>
        ) : !plant || !headline ? (
          <section className="rounded-lg border border-border bg-card px-6 py-12 text-center">
            <h2 className="font-display text-xl font-bold">Jūsų elektrinė dar jungiama prie stebėsenos</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Kai SGO prijungs jūsų elektrinę, čia matysite jos būseną ir gamybą. Jums nieko daryti nereikia.</p>
          </section>
        ) : (
          <>
            {list.length > 1 ? (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Pasirinkite elektrinę">
                {list.map((p) => (
                  <Button key={p.id} variant={p.id === plant.id ? "default" : "outline"} aria-pressed={p.id === plant.id} className="h-11 rounded-full"
                    onClick={() => navigate({ to: ".", search: () => ({ e: p.id }), replace: true })}>{p.name}</Button>
                ))}
              </div>
            ) : null}

            <section aria-labelledby="plant-state" className={cn("grid gap-4 rounded-lg border p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center", BANNER[headline.tone])}>
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{plant.name}{plant.capacity_kw > 0 ? ` · ${formatPower(plant.capacity_kw)}` : ""}{plant.city ? ` · ${plant.city}` : ""}</p>
                <h2 id="plant-state" className="mt-1 flex items-center gap-3 font-display text-xl font-extrabold sm:text-2xl">
                  <span className={cn("h-3 w-3 shrink-0 rounded-full", DOT[headline.tone])} aria-hidden="true" />
                  {headline.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{headline.text}</p>
                {plant.last_seen_at ? <p className="mt-2 text-xs text-muted-foreground">Duomenys atnaujinti {ltDate(plant.last_seen_at)}</p> : null}
              </div>
              <Button onClick={() => setHelpOpen(true)} variant={headline.tone === "ok" || headline.tone === "idle" ? "outline" : "default"} className="h-11 rounded-full">
                <LifeBuoy className="h-4 w-4" aria-hidden="true" /> Pranešti apie gedimą
              </Button>
            </section>

            <PlantMetrics plant={plant} />
            <ProductionChart plantId={plant.id} />
            <AlarmList plantId={plant.id} />
          </>
        )}

        <section aria-labelledby="care" className="grid gap-4 md:grid-cols-2">
          <h2 id="care" className="sr-only">Mano priežiūra</h2>
          <div className="min-w-0 rounded-lg border border-border bg-card p-5">
            <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Priežiūros planas</p>
            <p className="mt-2 font-display text-xl font-extrabold">{me.plan || "Planas nepasirinktas"}</p>
            <p className="mt-1 text-sm text-muted-foreground">{me.plan ? "Dėl plano keitimo susisiekite su SGO." : "Pasirinkite SGO priežiūros planą, kad elektrinė būtų stebima nuolat."}</p>
            <a href={publicSiteHref("/#planai")} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline">Peržiūrėti planus</a>
          </div>
          <div className="min-w-0 rounded-lg border border-border bg-card p-5">
            <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"><Wrench className="h-4 w-4 text-primary" aria-hidden="true" /> Jūsų rangovas</p>
            {me.partner ? (
              <>
                <p className="mt-2 break-words font-display text-xl font-extrabold">{me.partner.company || "Rangovas"}</p>
                {me.partner.contact_name ? <p className="mt-1 text-sm text-muted-foreground">{me.partner.contact_name}{me.partner.city ? ` · ${me.partner.city}` : ""}</p> : null}
                <div className="mt-2 grid gap-1 text-sm">
                  {me.partner.phone ? <a className="inline-flex min-h-11 items-center gap-2 text-primary" href={`tel:${me.partner.phone.replace(/\s+/g, "")}`}><Phone className="h-4 w-4" aria-hidden="true" />{me.partner.phone}</a> : null}
                  {me.partner.email ? <a className="inline-flex min-h-11 items-center gap-2 break-all text-primary" href={`mailto:${me.partner.email}`}><Mail className="h-4 w-4 shrink-0" aria-hidden="true" />{me.partner.email}</a> : null}
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 font-display text-xl font-extrabold">SGO</p>
                <p className="mt-1 text-sm text-muted-foreground">Rangovas dar nepriskirtas – jūsų elektrine rūpinasi SGO komanda.</p>
                <a className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm text-primary" href="tel:+37060606222"><Phone className="h-4 w-4" aria-hidden="true" />{SGO_PHONE}</a>
              </>
            )}
          </div>
        </section>
      </main>
      {helpOpen ? <HelpDialog plant={plant} onClose={() => setHelpOpen(false)} /> : null}
    </div>
  );
}

function HelpDialog({ plant, onClose }: { plant: Plant | null; onClose: () => void }) {
  const [message, setMessage] = useState("");
  const [touched, setTouched] = useState(false);
  const [done, setDone] = useState(false);
  const tooShort = message.trim().length < 5;
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("client_request_help", { _plant_id: plant?.id ?? (null as unknown as string), _message: message.trim() });
      if (error) throw error;
    },
    onSuccess: () => setDone(true),
    onError: (e) => toast.error(e instanceof Error && e.message.includes("too_many") ? "Šiandien jau gavome kelias jūsų užklausas. Jei skubu – skambinkite +370 606 06222." : "Nepavyko išsiųsti. Bandykite dar kartą arba skambinkite +370 606 06222."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!tooShort) send.mutate();
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog max-w-md">
        {done ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-primary" aria-hidden="true" />
            <DialogHeader className="mt-3">
              <DialogTitle className="text-center">Užklausa gauta!</DialogTitle>
              <DialogDescription className="text-center">SGO specialistas peržiūrės jūsų pranešimą ir susisieks su jumis. Jei skubu – skambinkite {SGO_PHONE}.</DialogDescription>
            </DialogHeader>
            <Button className="mt-5 w-full" onClick={onClose}>Gerai</Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Pranešti apie gedimą</DialogTitle>
              <DialogDescription>Aprašykite, ką pastebėjote. Užklausą gaus SGO{plant ? ` kartu su elektrinės „${plant.name}“ duomenimis` : ""}.</DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="grid gap-3" noValidate>
              <div className="grid gap-1.5">
                <Label htmlFor="help-msg">Kas nutiko?</Label>
                <Textarea id="help-msg" rows={5} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} onBlur={() => setTouched(true)}
                  aria-invalid={touched && tooShort} aria-describedby="help-err" className={cn(touched && tooShort && "border-destructive")} />
                <p id="help-err" aria-live="polite" className="min-h-5 text-xs text-destructive">{touched && tooShort ? "Trumpai aprašykite, kas nutiko (bent keli žodžiai)." : ""}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                <Button type="button" variant="outline" onClick={onClose}>Atšaukti</Button>
                <Button type="submit" disabled={send.isPending || tooShort}>{send.isPending ? "Siunčiama…" : "Siųsti užklausą"}</Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
