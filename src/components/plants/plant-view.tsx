import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { ALARM_SEVERITY, ALARM_STATUSES, formatEnergy, formatPower, isAlarmOpen, plantStatus, type PlantTone } from "@/lib/plants";
import { Stat, ltDate } from "@/components/admin/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type Plant = Tables<"plants">;
export type PlantAlarm = Tables<"plant_alarms">;

export const TONE_CLASS: Record<PlantTone, string> = {
  ok: "bg-primary/15 text-primary",
  idle: "bg-muted text-muted-foreground",
  warn: "bg-warning/15 text-warning",
  bad: "bg-destructive/15 text-destructive",
};

export function PlantStatusBadge({ status, className }: { status: string; className?: string }) {
  const s = plantStatus(status);
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", TONE_CLASS[s.tone], className)}>{s.label}</span>;
}

export function PlantMetrics({ plant }: { plant: Plant }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Dabar" value={formatPower(plant.current_power_kw)} {...(plant.capacity_kw > 0 ? { hint: `Įrengta galia ${formatPower(plant.capacity_kw)}` } : {})} />
      <Stat label="Šiandien" value={formatEnergy(plant.energy_today_kwh)} />
      <Stat label="Šį mėnesį" value={formatEnergy(plant.energy_month_kwh)} />
      <Stat label="Iš viso" value={formatEnergy(plant.energy_total_kwh)} />
    </div>
  );
}

const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function ProductionChart({ plantId }: { plantId: string }) {
  const [days, setDays] = useState<7 | 30>(30);
  const daily = useQuery({
    queryKey: ["plant-daily", plantId],
    queryFn: async () => {
      const from = new Date();
      from.setDate(from.getDate() - 29);
      const { data, error } = await supabase.from("plant_daily").select("day,energy_kwh").eq("plant_id", plantId).gte("day", isoDay(from)).order("day");
      if (error) throw error;
      return data;
    },
  });
  const rows = useMemo(() => {
    const from = new Date();
    from.setDate(from.getDate() - (days - 1));
    const min = isoDay(from);
    return (daily.data ?? []).filter((r) => r.day >= min).map((r) => ({ label: `${r.day.slice(8, 10)}.${r.day.slice(5, 7)}`, kwh: Number(r.energy_kwh) }));
  }, [daily.data, days]);
  const total = rows.reduce((sum, r) => sum + r.kwh, 0);

  return (
    <section aria-labelledby={`chart-${plantId}`} className="min-w-0 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="grid gap-3 sm:flex sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 id={`chart-${plantId}`} className="font-display text-lg font-bold">Gamyba pagal dienas</h3>
          {rows.length ? <p className="text-sm text-muted-foreground">Per {days} d. pagaminta {formatEnergy(total)}</p> : null}
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1" role="group" aria-label="Laikotarpis">
          {([7, 30] as const).map((d) => (
            <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}
              className={cn("min-h-11 rounded-full px-4 text-sm font-semibold sm:min-h-9", days === d ? "bg-background shadow-sm" : "text-muted-foreground")}>
              {d} d.
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 h-56">
        {daily.isLoading ? <Skeleton className="h-full w-full" /> : daily.isError ? (
          <p role="alert" className="flex h-full items-center justify-center text-center text-sm text-destructive">Nepavyko įkelti gamybos duomenų. Atnaujinkite puslapį.</p>
        ) : rows.length === 0 ? (
          <p className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">Gamybos duomenų už šį laikotarpį dar nėra.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} minTickGap={12} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} width={48} />
              <Tooltip cursor={{ fill: "var(--muted)" }} formatter={(v) => [`${v} kWh`, "Pagaminta"]}
                contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--popover-foreground)" }}
                labelStyle={{ color: "var(--muted-foreground)" }} />
              <Bar dataKey="kwh" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}

/** Alarm history of one plant. Staff can move an alarm through its handling states; owners only read. */
export function AlarmList({ plantId, staff = false }: { plantId: string; staff?: boolean }) {
  const qc = useQueryClient();
  const alarms = useQuery({
    queryKey: ["plant-alarms", plantId],
    queryFn: async () => {
      const { data, error } = await supabase.from("plant_alarms").select("*").eq("plant_id", plantId).order("started_at", { ascending: false }).limit(30);
      if (error) throw error;
      return data;
    },
  });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("plant_alarms").update({ status, resolved_at: isAlarmOpen(status) ? null : new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Sutrikimo būsena atnaujinta");
      qc.invalidateQueries({ queryKey: ["plant-alarms"] });
      qc.invalidateQueries({ queryKey: ["plant-alarms-open"] });
      qc.invalidateQueries({ queryKey: ["plant-alarms-new-count"] });
    },
    onError: () => toast.error("Nepavyko atnaujinti būsenos. Bandykite dar kartą."),
  });

  return (
    <section aria-labelledby={`alarms-${plantId}`} className="min-w-0 rounded-lg border border-border bg-card p-4 sm:p-5">
      <h3 id={`alarms-${plantId}`} className="font-display text-lg font-bold">Sutrikimai</h3>
      {alarms.isLoading ? <Skeleton className="mt-3 h-12 w-full" /> : alarms.isError ? (
        <p role="alert" className="mt-3 text-sm text-destructive">Nepavyko įkelti sutrikimų. Atnaujinkite puslapį.</p>
      ) : (alarms.data ?? []).length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Sutrikimų neužfiksuota.</p>
      ) : (
        <ul className="mt-3 grid gap-2">
          {(alarms.data ?? []).map((a) => {
            const open = isAlarmOpen(a.status);
            return (
              <li key={a.id} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="break-words">{a.title}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", open ? (a.severity === "kritinis" ? TONE_CLASS.bad : TONE_CLASS.warn) : TONE_CLASS.idle)}>
                      {open ? ALARM_SEVERITY[a.severity] ?? a.severity : "Išspręsta"}
                    </span>
                  </p>
                  {a.description ? <p className="mt-1 text-sm text-muted-foreground">{a.description}</p> : null}
                  <p className="mt-1 text-xs text-muted-foreground">Užfiksuota {ltDate(a.started_at)}{a.resolved_at ? ` · išspręsta ${ltDate(a.resolved_at)}` : ""}</p>
                </div>
                {staff ? (
                  <Select value={a.status} onValueChange={(status) => setStatus.mutate({ id: a.id, status })} disabled={setStatus.isPending}>
                    <SelectTrigger aria-label={`Sutrikimo „${a.title}“ būsena`} className="h-11 w-full sm:h-9 sm:w-40"><SelectValue /></SelectTrigger>
                    <SelectContent>{ALARM_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
