import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authRedirectOrigin } from "@/lib/hosts";
import { AuthShell } from "@/components/admin/AuthShell";
import { ClientPortal } from "@/components/plants/client-portal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";

const SGO_PHONE = "+370 606 06222";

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
  return <SignedInPortal userId={userId} />;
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
            <PasswordInput id="cl-password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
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

function SignedInPortal({ userId }: { userId: string }) {
  const { e } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <ClientPortal userId={userId} {...(e ? { selectedId: e } : {})}
    onSelect={(id) => navigate({ to: ".", search: () => ({ e: id }), replace: true })} />;
}
