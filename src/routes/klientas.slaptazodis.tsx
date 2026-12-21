import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/admin/AuthShell";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { passwordErrorMessage } from "@/lib/password-errors";

export const Route = createFileRoute("/klientas/slaptazodis")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Slaptažodžio nustatymas | SGO klientų savitarna" },
    { name: "description", content: "Susikurkite slaptažodį, kuriuo jungsitės prie SGO klientų savitarnos." },
    { property: "og:title", content: "Slaptažodžio nustatymas | SGO klientų savitarna" },
    { property: "og:description", content: "Susikurkite SGO klientų savitarnos slaptažodį." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: ClientPasswordPage,
});

function ClientPasswordPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"checking" | "ready" | "invalid">("checking");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => { if (active && session) setStatus("ready"); });
    supabase.auth.getSession().then(({ data }) => { if (active) setStatus((s) => (s === "ready" || data.session ? "ready" : "invalid")); });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (pw.length < 8) return setError("Slaptažodis turi būti bent 8 simbolių.");
    if (pw !== pw2) return setError("Slaptažodžiai nesutampa. Pakartokite naują slaptažodį.");
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: pw });
      if (updateError) return setError(passwordErrorMessage(updateError));
      toast.success("Slaptažodis išsaugotas");
      await navigate({ to: "/klientas", replace: true });
    } catch {
      setError(passwordErrorMessage({}));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Susikurkite slaptažodį" subtitle="Juo jungsitės prie savo elektrinės duomenų SGO savitarnoje.">
      {status === "checking" ? (
        <p role="status" className="text-sm text-muted-foreground">Tikrinama nuoroda…</p>
      ) : status === "invalid" ? (
        <div className="grid gap-4">
          <p role="alert" className="text-sm text-destructive">Nuoroda negalioja arba jau panaudota. Prisijungimo lange paspauskite „Pamiršote slaptažodį?“ – atsiųsime naują.</p>
          <Button variant="outline" asChild className="h-11"><Link to="/klientas">Į prisijungimą</Link></Button>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="cl-pw">Naujas slaptažodis</Label>
            <PasswordInput id="cl-pw" autoComplete="new-password" aria-describedby="cl-pw-hint" value={pw} onChange={(e) => setPw(e.target.value)} />
            <p id="cl-pw-hint" className="text-xs text-muted-foreground">Bent 8 simboliai. Rinkitės ilgą, unikalų slaptažodį.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cl-pw2">Pakartokite slaptažodį</Label>
            <PasswordInput id="cl-pw2" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </div>
          {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          <Button type="submit" disabled={busy || !pw || !pw2} className="h-11 rounded-full font-semibold">{busy ? "Saugoma…" : "Išsaugoti ir prisijungti"}</Button>
        </form>
      )}
    </AuthShell>
  );
}
