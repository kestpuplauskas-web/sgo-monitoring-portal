import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ChevronRight, Pencil, Plus, Search, Trash2, Eye } from "lucide-react";
import { ClientPreviewDialog } from "@/components/admin/client-preview-dialog";
import { supabase } from "@/integrations/supabase/client";
import { canAccess } from "@/lib/admin-roles";
import { useMyRoles } from "@/lib/use-my-roles";
import { PLANT_VENDORS, formatEnergy, formatPower } from "@/lib/plants";
import { AlarmList, PlantMetrics, PlantStatusBadge, ProductionChart, type Plant } from "@/components/plants/plant-view";
import { Empty, PageBody, PageHeader, Panel, Stat, ltDate } from "@/components/admin/ui";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

type PlantSearch = { b?: string; q?: string };

export const Route = createFileRoute("/_authenticated/admin/elektrines")({
  validateSearch: (search: Record<string, unknown>): PlantSearch => {
    const out: PlantSearch = {};
    const b = search["b"];
    const q = search["q"];
    if (typeof b === "string" && b) out.b = b;
    if (q != null && q !== "") out.q = String(q);
    return out;
  },
  head: () => ({ meta: [
    { title: "Elektrinių monitoringas | SGO administravimas" },
    { name: "description", content: "Visų SGO prižiūrimų saulės elektrinių būsena, gamyba ir sutrikimai." },
    { property: "og:title", content: "Elektrinių monitoringas | SGO" },
    { property: "og:description", content: "Visų SGO prižiūrimų saulės elektrinių būsena, gamyba ir sutrikimai." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: PlantsPage,
});

type ClientOpt = { id: string; name: string; city: string; inverter: string };
type PlantRow = Plant & { clients: { id: string; name: string } | null };

const FILTERS = [
  { value: "", label: "Visos" },
  { value: "gamina", label: "Gamina" },
  { value: "problemos", label: "Su sutrikimais" },
  { value: "neatsako", label: "Neatsako" },
  { value: "laukia", label: "Laukia duomenų" },
] as const;

function PlantsPage() {
  const qc = useQueryClient();
  const me = useMyRoles();
  const allowed = canAccess(me.data?.roles ?? [], "plants");
  const { b: filter = "", q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<PlantRow | "new" | null>(null);
  const [removing, setRemoving] = useState<PlantRow | null>(null);
  const [preview, setPreview] = useState<PlantRow | null>(null);

  const plants = useQuery({
    queryKey: ["plants"],
    enabled: allowed,
    queryFn: async () => {
      const { data, error } = await supabase.from("plants").select("*, clients(id,name)").order("name").limit(1000);
      if (error) throw error;
      return data as PlantRow[];
    },
  });
  const openAlarms = useQuery({
    queryKey: ["plant-alarms-open"],
    enabled: allowed,
    queryFn: async () => {
      const { data, error } = await supabase.from("plant_alarms").select("plant_id").neq("status", "issprestas").limit(1000);
      if (error) throw error;
      const counts = new Map<string, number>();
      for (const a of data) counts.set(a.plant_id, (counts.get(a.plant_id) ?? 0) + 1);
      return counts;
    },
  });
  const clients = useQuery({
    queryKey: ["clients-options"],
    enabled: allowed,
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("id,name,city,inverter").order("name").limit(1000);
      if (error) throw error;
      return data as ClientOpt[];
    },
  });

  const all = plants.data ?? [];
  const alarmCount = (id: string) => openAlarms.data?.get(id) ?? 0;
  const hasProblem = (p: PlantRow) => p.status === "sutrikimas" || alarmCount(p.id) > 0;
  const matches = (p: PlantRow, f: string) => f === "" || (f === "problemos" ? hasProblem(p) : p.status === f);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all.filter((p) => matches(p, filter) && (!s || [p.name, p.city, p.vendor, p.serial_no, p.clients?.name ?? ""].some((v) => v.toLowerCase().includes(s))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, filter, q, openAlarms.data]);
  const opened = all.find((p) => p.id === openId) ?? null;

  const setSearch = (next: PlantSearch) => navigate({ to: ".", search: () => next, replace: true });
  const withQ = (b: string): PlantSearch => ({ ...(b ? { b } : {}), ...(q ? { q } : {}) });

  const refresh = () => qc.invalidateQueries({ queryKey: ["plants"] });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("plants").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Elektrinė pašalinta"); setRemoving(null); setOpenId(null); refresh(); },
    onError: () => toast.error("Nepavyko pašalinti elektrinės. Bandykite dar kartą."),
  });

  if (me.data && !allowed) return <PageBody><Empty title="Neturite prieigos">Elektrinių monitoringą mato administratoriai ir vadybininkai.</Empty></PageBody>;

  return (
    <>
      <PageHeader
        title="Elektrinių monitoringas"
        description="Visos SGO prižiūrimos elektrinės vienoje vietoje. Momentinė galia, gamyba ir sutrikimai atsiranda, kai elektrinė prijungiama prie gamintojo duomenų."
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Pridėti elektrinę</Button>}
      />
      <PageBody className="grid gap-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="Elektrinių" value={plants.isLoading ? "…" : all.length} />
          <Stat label="Gamina" value={plants.isLoading ? "…" : all.filter((p) => p.status === "gamina").length} />
          <Stat label="Su sutrikimais" value={plants.isLoading ? "…" : all.filter(hasProblem).length} />
          <Stat label="Neatsako" value={plants.isLoading ? "…" : all.filter((p) => p.status === "neatsako").length} />
          <Stat label="Bendra galia" value={plants.isLoading ? "…" : formatPower(all.reduce((sum, p) => sum + Number(p.capacity_kw), 0))} />
        </div>

        <div className="grid gap-3">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input aria-label="Paieška" placeholder="Ieškoti pagal pavadinimą, klientą, miestą…" value={q}
              onChange={(e) => setSearch({ ...(filter ? { b: filter } : {}), ...(e.target.value ? { q: e.target.value } : {}) })} className="h-10 pl-9" />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtras pagal būseną">
            {FILTERS.map((f) => (
              <Button key={f.value} variant={filter === f.value ? "default" : "outline"} aria-pressed={filter === f.value} onClick={() => setSearch(withQ(f.value))} className="h-11 rounded-full sm:h-9">
                {f.label} ({all.filter((p) => matches(p, f.value)).length})
              </Button>
            ))}
          </div>
        </div>

        {plants.isLoading ? (
          <div className="grid gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : plants.isError ? (
          <Empty title="Nepavyko įkelti elektrinių"><button className="text-primary underline" onClick={() => plants.refetch()}>Bandyti dar kartą</button></Empty>
        ) : list.length === 0 ? (
          <Empty title={all.length ? "Nieko nerasta" : "Elektrinių dar nėra"}>
            {all.length ? "Pakeiskite paiešką arba filtrą." : "Paspauskite „Pridėti elektrinę“ ir priskirkite ją klientui – tada klientas matys ją savo savitarnoje."}
          </Empty>
        ) : (
          <>
            <ul className="grid gap-3 md:hidden">
              {list.map((p) => (
                <li key={p.id}>
                  <Button variant="outline" onClick={() => setOpenId(p.id)} className="grid h-auto w-full grid-cols-[minmax(0,1fr)_auto] gap-3 whitespace-normal rounded-lg bg-card p-4 text-left">
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold">{p.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{p.clients?.name ?? "Klientas nepriskirtas"}{p.city ? ` · ${p.city}` : ""}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                        <PlantStatusBadge status={p.status} />
                        {alarmCount(p.id) ? <span className="rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-warning">Sutrikimų: {alarmCount(p.id)}</span> : null}
                      </div>
                      <p className="mt-2 text-sm">{formatPower(p.current_power_kw)} · šiandien {formatEnergy(p.energy_today_kwh)}</p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                  </Button>
                </li>
              ))}
            </ul>
            <Panel className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 font-semibold">Elektrinė</th>
                    <th className="px-4 py-3 font-semibold">Klientas</th>
                    <th className="px-4 py-3 font-semibold">Būsena</th>
                    <th className="px-4 py-3 text-right font-semibold">Dabar</th>
                    <th className="px-4 py-3 text-right font-semibold">Šiandien</th>
                    <th className="px-4 py-3 font-semibold">Paskutiniai duomenys</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((p) => (
                    <tr key={p.id} onClick={() => setOpenId(p.id)} className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <button type="button" className="text-left font-semibold hover:text-primary" onClick={(e) => { e.stopPropagation(); setOpenId(p.id); }}>{p.name}</button>
                        <p className="text-xs text-muted-foreground">{[p.vendor, p.capacity_kw > 0 ? formatPower(p.capacity_kw) : "", p.city].filter(Boolean).join(" · ")}</p>
                      </td>
                      <td className="px-4 py-3">{p.clients?.name ?? <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive">Nepriskirtas</span>}</td>
                      <td className="px-4 py-3">
                        <span className="flex flex-wrap items-center gap-2">
                          <PlantStatusBadge status={p.status} />
                          {alarmCount(p.id) ? <span className="rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-warning">Sutrikimų: {alarmCount(p.id)}</span> : null}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatPower(p.current_power_kw)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatEnergy(p.energy_today_kwh)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{ltDate(p.last_seen_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          </>
        )}
      </PageBody>

      {opened ? (
        <Dialog open={!preview} onOpenChange={(v) => !v && setOpenId(null)}>
          <DialogContent className="admin-dialog max-h-[calc(100dvh-24px)] max-w-3xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">{opened.name} <PlantStatusBadge status={opened.status} /></DialogTitle>
              <DialogDescription>{opened.clients?.name ?? "Klientas nepriskirtas"}{opened.city ? ` · ${opened.city}` : ""}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              {opened.client_id && me.data?.roles.includes("admin") ? <Button variant="outline" className="h-auto min-h-11 whitespace-normal justify-self-start" onClick={() => setPreview(opened)}><Eye className="h-4 w-4 shrink-0" /> Peržiūrėti kliento akimis</Button> : null}
              <PlantMetrics plant={opened} />
              <ProductionChart plantId={opened.id} />
              <AlarmList plantId={opened.id} staff />
              <dl className="grid gap-x-6 gap-y-2 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
                {([
                  ["Gamintojas", opened.vendor],
                  ["Inverteris", opened.inverter_model],
                  ["Serijinis numeris", opened.serial_no],
                  ["ID gamintojo sistemoje", opened.external_id],
                  ["Adresas", opened.address],
                  ["Paskutiniai duomenys", opened.last_seen_at ? ltDate(opened.last_seen_at) : ""],
                ] as const).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="break-words">{v || "—"}</dd>
                  </div>
                ))}
              </dl>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                <Button variant="outline" onClick={() => setRemoving(opened)}><Trash2 className="h-4 w-4" /> Pašalinti</Button>
                <Button onClick={() => setEditing(opened)}><Pencil className="h-4 w-4" /> Redaguoti</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}

      {preview?.client_id ? <ClientPreviewDialog clientId={preview.client_id} name={preview.clients?.name ?? "Klientas"} initialPlantId={preview.id} onClose={() => setPreview(null)} /> : null}

      {editing ? <PlantForm plant={editing === "new" ? null : editing} clients={clients.data ?? []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} /> : null}

      <AlertDialog open={!!removing} onOpenChange={(v) => !v && setRemoving(null)}>
        <AlertDialogContent className="admin-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Pašalinti elektrinę „{removing?.name}“?</AlertDialogTitle>
            <AlertDialogDescription>Kartu bus ištrinta jos gamybos istorija ir sutrikimai. Klientas jos nebematys savo savitarnoje. Šio veiksmo atšaukti negalima.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Atšaukti</AlertDialogCancel>
            <AlertDialogAction disabled={remove.isPending} onClick={(e) => { e.preventDefault(); if (removing) remove.mutate(removing.id); }}>{remove.isPending ? "Šalinama…" : "Pašalinti"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

const NO_CLIENT = "none";

function PlantForm({ plant, clients, onClose, onSaved }: { plant: PlantRow | null; clients: ClientOpt[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    name: plant?.name ?? "",
    client_id: plant?.client_id ?? NO_CLIENT,
    vendor: plant?.vendor ?? "",
    capacity: plant && plant.capacity_kw > 0 ? String(plant.capacity_kw) : "",
    city: plant?.city ?? "",
    address: plant?.address ?? "",
    inverter_model: plant?.inverter_model ?? "",
    serial_no: plant?.serial_no ?? "",
    external_id: plant?.external_id ?? "",
  });
  const [touched, setTouched] = useState({ name: false, capacity: false });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const capacity = f.capacity.trim() === "" ? 0 : Number(f.capacity.replace(",", "."));
  const nameError = f.name.trim().length < 2 ? "Įrašykite elektrinės pavadinimą (bent 2 simboliai)." : "";
  const capacityError = !Number.isFinite(capacity) || capacity < 0 || capacity > 100_000 ? "Galia turi būti skaičius kilovatais, pvz. 10 arba 9,6." : "";

  function pickClient(id: string) {
    const c = clients.find((x) => x.id === id);
    setF((prev) => ({
      ...prev,
      client_id: id,
      city: prev.city || c?.city || "",
      inverter_model: prev.inverter_model || c?.inverter || "",
      name: prev.name || (c ? `${c.name} elektrinė` : ""),
    }));
  }

  const save = useMutation({
    mutationFn: async () => {
      const row = {
        name: f.name.trim(),
        client_id: f.client_id === NO_CLIENT ? null : f.client_id,
        vendor: f.vendor,
        capacity_kw: capacity,
        city: f.city.trim(),
        address: f.address.trim(),
        inverter_model: f.inverter_model.trim(),
        serial_no: f.serial_no.trim(),
        external_id: f.external_id.trim(),
      };
      const { error } = plant ? await supabase.from("plants").update(row).eq("id", plant.id) : await supabase.from("plants").insert(row);
      if (error) throw error;
    },
    onSuccess: () => { toast.success(plant ? "Elektrinės duomenys išsaugoti" : "Elektrinė pridėta"); onSaved(); },
    onError: () => toast.error("Nepavyko išsaugoti. Patikrinkite duomenis ir bandykite dar kartą."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setTouched({ name: true, capacity: true });
    if (nameError || capacityError) return;
    save.mutate();
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog max-w-lg">
        <DialogHeader>
          <DialogTitle>{plant ? "Redaguoti elektrinę" : "Pridėti elektrinę"}</DialogTitle>
          <DialogDescription>Priskirta klientui elektrinė matoma jo savitarnoje.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-3" noValidate>
          <div className="grid gap-1.5">
            <Label htmlFor="pl-client">Klientas</Label>
            <Select value={f.client_id} onValueChange={pickClient}>
              <SelectTrigger id="pl-client" className="h-11"><SelectValue placeholder="Pasirinkite klientą" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_CLIENT}>Kol kas nepriskirti</SelectItem>
                {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}{c.city ? ` (${c.city})` : ""}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="pl-name">Elektrinės pavadinimas *</Label>
            <Input id="pl-name" value={f.name} onChange={set("name")} onBlur={() => setTouched((t) => ({ ...t, name: true }))} aria-invalid={touched.name && !!nameError} aria-describedby="pl-name-err" className={cn(touched.name && nameError && "border-destructive")} />
            <p id="pl-name-err" aria-live="polite" className="min-h-5 text-xs text-destructive">{touched.name ? nameError : ""}</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="pl-vendor">Inverterio gamintojas</Label>
            <Select value={f.vendor} onValueChange={(v) => setF({ ...f, vendor: v })}>
              <SelectTrigger id="pl-vendor" className="h-11"><SelectValue placeholder="Pasirinkite gamintoją" /></SelectTrigger>
              <SelectContent>{PLANT_VENDORS.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="pl-cap">Įrengta galia, kW</Label>
            <Input id="pl-cap" inputMode="decimal" value={f.capacity} onChange={set("capacity")} onBlur={() => setTouched((t) => ({ ...t, capacity: true }))} aria-invalid={touched.capacity && !!capacityError} aria-describedby="pl-cap-err" className={cn(touched.capacity && capacityError && "border-destructive")} />
            <p id="pl-cap-err" aria-live="polite" className="min-h-5 text-xs text-destructive">{touched.capacity ? capacityError : ""}</p>
          </div>
          <div className="grid gap-1.5"><Label htmlFor="pl-city">Miestas</Label><Input id="pl-city" value={f.city} onChange={set("city")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="pl-addr">Adresas</Label><Input id="pl-addr" autoComplete="off" value={f.address} onChange={set("address")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="pl-inv">Inverterio modelis</Label><Input id="pl-inv" value={f.inverter_model} onChange={set("inverter_model")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="pl-sn">Serijinis numeris</Label><Input id="pl-sn" value={f.serial_no} onChange={set("serial_no")} /></div>
          <div className="grid gap-1.5">
            <Label htmlFor="pl-ext">Elektrinės ID gamintojo sistemoje</Label>
            <Input id="pl-ext" value={f.external_id} onChange={set("external_id")} aria-describedby="pl-ext-hint" />
            <p id="pl-ext-hint" className="text-xs text-muted-foreground">Neprivaloma. Pagal šį numerį elektrinė bus susieta su gamintojo duomenimis.</p>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>Atšaukti</Button>
            <Button type="submit" disabled={save.isPending || f.name.trim().length < 2}>{save.isPending ? "Saugoma…" : "Išsaugoti"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
