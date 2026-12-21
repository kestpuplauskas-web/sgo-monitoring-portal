import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ShieldCheck, Plug } from 'lucide-react';
import { solisConnection } from '@/lib/solis.functions';
import { useMyRoles } from '@/lib/use-my-roles';
import { canAccess } from '@/lib/admin-roles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/_authenticated/admin/integracijos')({
  head: () => ({ meta: [{ title: 'Inverterių integracijos | SGO' }, { name: 'description', content: 'Saugus SolisCloud prieigos valdymas.' }, { property: 'og:title', content: 'Inverterių integracijos | SGO' }, { property: 'og:description', content: 'Saugus SolisCloud prieigos valdymas.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: Integrations,
});
function Integrations() {
  const me = useMyRoles();
  if (me.isLoading) return <p className="p-6">Tikrinamos teisės…</p>;
  if (!canAccess(me.data?.roles ?? [], 'integrations')) return <p className="p-6">Integracijos prieinamos tik administratoriui.</p>;
  return <SolisSettings />;
}
function SolisSettings() {
  const call = useServerFn(solisConnection);
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ['solis-connection'], queryFn: () => call({ data: { action: 'status' } }) });
  const [keyId, setKeyId] = useState('');
  const [keySecret, setKeySecret] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [blurred, setBlurred] = useState({ id: false, secret: false });
  const save = useMutation({ mutationFn: () => call({ data: { action: 'save', keyId, keySecret } }), onSuccess: (data) => { setKeyId(''); setKeySecret(''); setEditing(false); setBlurred({ id: false, secret: false }); setResult(null); toast.success(data.message); qc.invalidateQueries({ queryKey: ['solis-connection'] }); }, onError: () => toast.error('Nepavyko išsaugoti raktų. Duomenys liko formoje – bandykite dar kartą.') });
  const test = useMutation({ mutationFn: () => call({ data: { action: 'test' } }), onSuccess: setResult, onError: () => setResult({ ok: false, message: 'Nepavyko patikrinti ryšio. Bandykite dar kartą.' }) });
  const pending = save.isPending || test.isPending;
  return <main className="mx-auto max-w-4xl p-4 sm:p-8">
    <h1 className="font-display text-2xl font-bold sm:text-3xl">Inverterių integracijos</h1>
    <p className="mt-2 text-sm text-muted-foreground">Prijunkite gamintojo paskyrą, kurioje matomos prižiūrimos elektrinės.</p>
    <section className="mt-6 max-w-xl rounded-2xl border border-border bg-card p-5 sm:p-7">
      <h2 className="flex items-center gap-2 text-xl font-semibold"><Plug className="h-5 w-5 text-primary" />SolisCloud</h2>
      <p role="status" className="mt-3 text-sm">{status.isPending ? 'Tikrinama išsaugojimo būsena…' : status.isError ? 'Nepavyko patikrinti būsenos.' : status.data?.configured ? 'Raktai išsaugoti' : 'Raktai dar nesuvesti'}</p>
      {status.isError ? <Button variant="outline" className="mt-3 min-h-11" onClick={() => status.refetch()}>Bandyti dar kartą</Button> : null}
      <p className="mt-4 text-sm leading-6 text-muted-foreground">SolisCloud paskyroje atidarykite „API Management“, aktyvuokite API ir pasirinkite „View Key“. Naudokite paskyrą, turinčią prieigą prie norimų elektrinių.</p>
      {!status.isPending && !status.isError && (!status.data?.configured || editing) ? <form className="mt-5 grid gap-4" onSubmit={(e) => { e.preventDefault(); if (keyId.trim() && keySecret.trim()) save.mutate(); }}>
        <div><Label htmlFor="solis-id">KeyId</Label><Input id="solis-id" type="password" autoComplete="new-password" value={keyId} maxLength={500} className="mt-2 h-11" onChange={(e) => setKeyId(e.target.value)} onBlur={() => setBlurred((v) => ({ ...v, id: true }))} aria-invalid={blurred.id && !keyId.trim()} />{blurred.id && !keyId.trim() ? <p className="mt-1 text-sm text-destructive">Įveskite KeyId.</p> : null}</div>
        <div><Label htmlFor="solis-secret">KeySecret</Label><Input id="solis-secret" type="password" autoComplete="new-password" value={keySecret} maxLength={2000} className="mt-2 h-11" onChange={(e) => setKeySecret(e.target.value)} onBlur={() => setBlurred((v) => ({ ...v, secret: true }))} aria-invalid={blurred.secret && !keySecret.trim()} />{blurred.secret && !keySecret.trim() ? <p className="mt-1 text-sm text-destructive">Įveskite KeySecret.</p> : null}</div>
        <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />Raktai saugomi užšifruoti. Išsaugotų reikšmių peržiūrėti negalima – galite jas pakeisti įvesdami iš naujo.</p>
        <div className="flex flex-wrap gap-2"><Button type="submit" className="min-h-11" disabled={pending || !keyId.trim() || !keySecret.trim()}>{save.isPending ? 'Saugoma…' : 'Išsaugoti raktus'}</Button>{editing ? <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={() => { setEditing(false); setKeyId(''); setKeySecret(''); }}>Atšaukti</Button> : null}</div>
      </form> : null}
      {status.data?.configured && !editing ? <div className="mt-5 flex flex-wrap gap-2"><Button className="min-h-11" disabled={pending} onClick={() => { setResult(null); test.mutate(); }}>{test.isPending ? 'Tikrinamas ryšys…' : 'Patikrinti ryšį'}</Button><Button variant="outline" className="min-h-11" disabled={pending} onClick={() => { setEditing(true); setResult(null); }}>Pakeisti raktus</Button></div> : null}
      {result ? <p role="status" className={`mt-4 rounded-lg border p-3 text-sm ${result.ok ? 'border-border bg-muted' : 'border-destructive text-destructive'}`}>{result.message}</p> : null}
      <p className="mt-5 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">Ši skiltis skirta raktų išsaugojimui ir ryšio patikrai. Automatinis elektrinių gamybos duomenų nuskaitymas dar neįjungtas.</p>
    </section>
  </main>;
}
