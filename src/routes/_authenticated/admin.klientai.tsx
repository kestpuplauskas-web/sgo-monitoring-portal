import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { inviteClientToPortal } from "@/lib/client-portal.functions";
import { toast } from "sonner";
import { AlertTriangle, Download, Search, ChevronRight, Eye } from "lucide-react";
import { ClientPreviewDialog } from "@/components/admin/client-preview-dialog";
import { useMyRoles } from "@/lib/use-my-roles";
import { supabase } from "@/integrations/supabase/client";
import { Empty, PageBody, PageHeader, Panel, StatusPill, ltDate } from "@/components/admin/ui";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/klientai")({
  head: () => ({ meta: [
    { title: "Klientų registras | SGO administravimas" },
    { name: "description", content: "Klientų registras SGO valdymo sistemoje." },
    { property: "og:title", content: "Klientų registras | SGO" },
    { property: "og:description", content: "Klientų registras SGO valdymo sistemoje." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: ClientsPage,
});

type PartnerOpt = { id: string; company: string; status: string };
type ClientEdit = Pick<ClientRow, "id" | "name" | "phone" | "city" | "inverter" | "notes" | "partner_id">;
type ClientRow = {
  id: string; name: string; email: string; phone: string; city: string; inverter: string; notes: string; created_at: string; partner_id: string | null; user_id: string | null;
  plan_orders: { id: string; order_no: string; plan_name: string; status: string; created_at: string }[];
  partner_clients: { plan_name: string; origin: string } | null;
};

function ClientsPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<ClientRow | null>(null);
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);

  const partners = useQuery({
    queryKey: ["partners-options"],
    queryFn: async () => {
      const { data, error } = await supabase.from("partners").select("id,company,status").order("company");
      if (error) throw error;
      return data as PartnerOpt[];
    },
  });
  const partnerName = (id: string | null) => (id ? (partners.data ?? []).find((p) => p.id === id)?.company || "Rangovas" : "");

  const clients = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clients")
        .select("*, plan_orders(id,order_no,plan_name,status,created_at), partner_clients(plan_name,origin)")
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data as ClientRow[];
    },
  });

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (clients.data ?? []).filter((c) => (!onlyUnassigned || !c.partner_id) && (!s || [c.name, c.email, c.phone, c.city].some((v) => v.toLowerCase().includes(s))));
  }, [clients.data, q, onlyUnassigned]);
  const unassigned = (clients.data ?? []).filter((c) => !c.partner_id).length;

  const save = useMutation({
    mutationFn: async (c: ClientEdit) => {
      const { error } = await supabase.from("clients").update(c).eq("id", c.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Kliento duomenys išsaugoti"); qc.invalidateQueries({ queryKey: ["clients"] }); qc.invalidateQueries({ queryKey: ["partner-clients-all"] }); setOpen(null); },
    onError: () => toast.error("Nepavyko išsaugoti"),
  });

  function exportCsv() {
    const rows = [["Vardas", "El. paštas", "Telefonas", "Vieta", "Inverteris", "Rangovas", "Planai", "Užregistruotas"]];
    for (const c of list) rows.push([c.name, c.email, c.phone, c.city, c.inverter, partnerName(c.partner_id), c.plan_orders.map((o) => o.plan_name).join("; ") || c.partner_clients?.plan_name || "", ltDate(c.created_at, false)]);
    const csv = "\uFEFF" + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "sgo-klientai.csv";
    a.click();
  }

  return (
    <>
      <PageHeader
        title="Klientų registras"
        description="Čia matomi visi klientai: užsakę planą svetainėje ir pridėti rangovų savo aplinkoje. Klientui be rangovo priskirkite rangovą – tada rangovas matys jį savo aplinkoje."
        actions={<Button variant="outline" onClick={exportCsv} disabled={!list.length}><Download className="h-4 w-4" /> Atsisiųsti CSV</Button>}
      />
      <PageBody className="grid gap-6">
        <div className="grid gap-3 sm:flex sm:items-center">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input aria-label="Paieška" placeholder="Ieškoti kliento…" value={q} onChange={(e) => setQ(e.target.value)} className="h-10 pl-9" />
        </div>
        {unassigned > 0 || onlyUnassigned ? (
          <Button variant={onlyUnassigned ? "default" : "outline"} aria-pressed={onlyUnassigned} onClick={() => setOnlyUnassigned((v) => !v)} className="h-11 sm:h-10">
            <AlertTriangle className="h-4 w-4" /> Be rangovo ({unassigned})
          </Button>
        ) : null}
        </div>
        {clients.isLoading ? (
          <div className="grid gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : list.length === 0 ? (
          <Empty title={clients.data?.length ? "Nieko nerasta" : "Klientų dar nėra"}>
            {clients.data?.length ? "Pabandykite kitą paiešką." : "Pirmasis klientas atsiras, kai kas nors užsakys planą svetainėje arba jį pridės rangovas."}
          </Empty>
        ) : (
          <>
          <ul className="grid gap-3 md:hidden">{list.map((c) => {
            const last = [...c.plan_orders].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
            return <li key={c.id}><Button variant="outline" onClick={() => setOpen(c)} className="grid h-auto w-full grid-cols-[minmax(0,1fr)_auto] gap-3 whitespace-normal rounded-lg bg-card p-4 text-left"><div className="min-w-0"><p className="break-words text-base font-semibold">{c.name}</p><p className="mt-1 break-all text-xs text-muted-foreground">{c.email}</p><p className="mt-1 text-xs text-muted-foreground">{c.phone} · {c.city}</p><p className="mt-1 text-xs">{c.partner_id ? <span className="text-muted-foreground">Rangovas: {partnerName(c.partner_id)}</span> : <span className="font-semibold text-destructive">Rangovas nepriskirtas</span>}</p>{last ? <div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span>{last.plan_name}</span><StatusPill status={last.status} /></div> : c.partner_clients?.plan_name ? <p className="mt-3 text-sm">{c.partner_clients.plan_name}</p> : null}{c.partner_clients?.origin === "rangovas" ? <p className="mt-1 text-xs text-muted-foreground">Pridėjo rangovas</p> : null}</div><ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" /></Button></li>;
          })}</ul>
          <Panel className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-3 font-semibold">Klientas</th>
                  <th className="px-4 py-3 font-semibold">Telefonas</th>
                  <th className="px-4 py-3 font-semibold">Vieta</th>
                  <th className="px-4 py-3 font-semibold">Rangovas</th>
                  <th className="px-4 py-3 font-semibold">Dabartinis planas</th>
                  <th className="px-4 py-3 font-semibold">Užregistruotas</th>
                </tr>
              </thead>
              <tbody>
                {list.map((c) => {
                  const last = [...c.plan_orders].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
                  return (
                    <tr key={c.id} onClick={() => setOpen(c)} className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/40">
                      <td className="px-4 py-3"><p className="font-semibold">{c.name}</p><p className="text-xs text-muted-foreground">{c.email}</p></td>
                      <td className="px-4 py-3">{c.phone}</td>
                      <td className="px-4 py-3">{c.city}</td>
                      <td className="px-4 py-3">{c.partner_id ? <><p>{partnerName(c.partner_id)}</p>{c.partner_clients?.origin === "rangovas" ? <p className="text-xs text-muted-foreground">Pridėjo rangovas</p> : null}</> : <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive">Nepriskirtas</span>}</td>
                      <td className="px-4 py-3">{last ? <span className="flex items-center gap-2">{last.plan_name} <StatusPill status={last.status} /></span> : c.partner_clients?.plan_name || "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{ltDate(c.created_at, false)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Panel>
          </>
        )}
      </PageBody>
      {open ? <ClientDialog client={open} partners={partners.data ?? []} onClose={() => setOpen(null)} onSave={(c) => save.mutate(c)} saving={save.isPending} /> : null}
    </>
  );
}

function ClientDialog({ client, partners, onClose, onSave, saving }: { client: ClientRow; partners: PartnerOpt[]; onClose: () => void; onSave: (c: ClientEdit) => void; saving: boolean }) {
  const me = useMyRoles();
  const [preview, setPreview] = useState(false);
  const [partnerId, setPartnerId] = useState<string | null>(client.partner_id);
  const options = partners.filter((p) => p.status === "aktyvus" || p.id === client.partner_id);
  const [f, setF] = useState({ name: client.name, phone: client.phone, city: client.city, inverter: client.inverter, notes: client.notes });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const qc = useQueryClient();
  const inviteFn = useServerFn(inviteClientToPortal);
  const [hasAccess, setHasAccess] = useState(!!client.user_id);
  const invite = useMutation({
    mutationFn: () => inviteFn({ data: { clientId: client.id } }),
    onSuccess: (r) => {
      setHasAccess(true);
      toast.success(r.invited ? `Kvietimas išsiųstas adresu ${r.email}` : `Slaptažodžio nustatymo nuoroda išsiųsta adresu ${r.email}`);
      qc.invalidateQueries({ queryKey: ["clients"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Nepavyko išsiųsti kvietimo"),
  });
  return (
    <>
    <Dialog open={!preview} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog max-w-lg">
        <DialogHeader>
          <DialogTitle>{client.name}</DialogTitle>
          <DialogDescription>{client.email}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="c-partner">Priskirtas rangovas</Label>
            <Select value={partnerId ?? ""} onValueChange={setPartnerId}>
              <SelectTrigger id="c-partner" className={partnerId ? "h-11" : "h-11 border-destructive"}><SelectValue placeholder="Pasirinkite rangovą" /></SelectTrigger>
              <SelectContent>{options.map((p) => <SelectItem key={p.id} value={p.id}>{p.company || "Be pavadinimo"}{p.status === "aktyvus" ? "" : " (neaktyvus)"}</SelectItem>)}</SelectContent>
            </Select>
            <p className={partnerId ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>
              {options.length === 0 ? "Aktyvių rangovų dar nėra – pirmiausia patvirtinkite rangovą skiltyje „Partneriai“." : partnerId ? "Rangovas mato šį klientą savo aplinkoje, skiltyje „Mano klientai“." : "Klientas negali likti be rangovo – pasirinkite rangovą iš sąrašo."}
            </p>
          </div>
          <div className="grid gap-1.5"><Label htmlFor="c-name">Vardas ir pavardė</Label><Input id="c-name" value={f.name} onChange={set("name")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="c-phone">Telefonas</Label><Input id="c-phone" type="tel" value={f.phone} onChange={set("phone")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="c-city">Elektrinės vieta</Label><Input id="c-city" value={f.city} onChange={set("city")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="c-inv">Inverteris</Label><Input id="c-inv" value={f.inverter} onChange={set("inverter")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="c-notes">Pastabos</Label><Textarea id="c-notes" rows={3} value={f.notes} onChange={set("notes")} /></div>
        </div>
        <div className="grid gap-2 rounded-lg border border-border p-3">
          <p className="text-sm font-semibold">Kliento savitarna</p>
          {me.data?.roles.includes("admin") ? <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal" onClick={() => setPreview(true)}><Eye className="h-4 w-4 shrink-0" /> Peržiūrėti kliento akimis</Button> : null}
          <p className="text-xs text-muted-foreground">
            {!client.email ? "Klientas neturi el. pašto adreso, todėl prisijungimo suteikti negalima." : hasAccess ? "Prieiga suteikta – klientas jungiasi savo el. paštu ir mato tik savo elektrinę." : "Klientas dar neturi prisijungimo. Išsiųskite kvietimą – jis susikurs slaptažodį ir matys savo elektrinę."}
          </p>
          {client.email ? (
            <Button type="button" variant="outline" disabled={invite.isPending} onClick={() => invite.mutate()}>
              {invite.isPending ? "Siunčiama…" : hasAccess ? "Siųsti slaptažodžio nuorodą" : "Pakviesti į savitarną"}
            </Button>
          ) : null}
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Užsakymų istorija</p>
          <ul className="grid gap-2 text-sm">
            {client.plan_orders.length === 0 ? <li className="text-muted-foreground">Užsakymų nėra</li> : null}
            {client.plan_orders.map((o) => (
              <li key={o.id} className="grid gap-2 sm:flex sm:items-center sm:justify-between rounded-lg border border-border px-3 py-2">
                <span><span className="font-mono text-xs">{o.order_no}</span> · {o.plan_name}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">{ltDate(o.created_at, false)} <StatusPill status={o.status} /></span>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button variant="outline" onClick={onClose}>Atšaukti</Button>
          <Button disabled={saving || f.name.trim().length < 2} onClick={() => onSave({ id: client.id, ...f, partner_id: partnerId })}>{saving ? "Saugoma…" : "Išsaugoti"}</Button>
        </div>
      </DialogContent>
    </Dialog>
    {preview ? <ClientPreviewDialog clientId={client.id} name={client.name} onClose={() => setPreview(false)} /> : null}
    </>
  );
}
