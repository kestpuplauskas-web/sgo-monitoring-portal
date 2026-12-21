// Shared vocabulary for solar plant monitoring: used by the staff panel and the client portal.
export type PlantTone = "ok" | "idle" | "warn" | "bad";

export const PLANT_STATUSES = {
  laukia: { label: "Laukiama duomenų", tone: "idle" },
  gamina: { label: "Gamina", tone: "ok" },
  miega: { label: "Miega (naktis)", tone: "idle" },
  sutrikimas: { label: "Sutrikimas", tone: "warn" },
  neatsako: { label: "Neatsako", tone: "bad" },
} as const satisfies Record<string, { label: string; tone: PlantTone }>;

export type PlantStatus = keyof typeof PLANT_STATUSES;

export function plantStatus(status: string): { label: string; tone: PlantTone } {
  return status in PLANT_STATUSES ? PLANT_STATUSES[status as PlantStatus] : { label: status || "Nežinoma", tone: "idle" };
}

export const PLANT_VENDORS = ["Solis", "Huawei", "Sungrow", "GoodWe", "FoxESS", "SolarEdge", "SolaX", "Fronius", "Growatt", "Deye", "Solplanet", "Kita"] as const;

export const ALARM_STATUSES = [
  { value: "naujas", label: "Naujas" },
  { value: "perziuretas", label: "Peržiūrėtas" },
  { value: "sprendziamas", label: "Sprendžiamas" },
  { value: "issprestas", label: "Išspręstas" },
] as const;

export const ALARM_SEVERITY: Record<string, string> = { info: "Informacija", ispejimas: "Įspėjimas", kritinis: "Kritinis" };

export const isAlarmOpen = (status: string) => status !== "issprestas";

const nf = (digits: number) => new Intl.NumberFormat("lt-LT", { maximumFractionDigits: digits });

export function formatPower(kw: number | null | undefined): string {
  return kw == null ? "—" : `${nf(2).format(kw)} kW`;
}

export function formatEnergy(kwh: number | null | undefined): string {
  if (kwh == null) return "—";
  return kwh >= 10_000 ? `${nf(1).format(kwh / 1000)} MWh` : `${nf(1).format(kwh)} kWh`;
}

/** What the plant owner is told at a glance; open alarms outrank a "producing" status. */
export function clientHeadline(status: string, openAlarms: number): { tone: PlantTone; title: string; text: string } {
  if (status === "neatsako") {
    return { tone: "bad", title: "Elektrinė nesiunčia duomenų", text: "Negauname duomenų iš jūsų elektrinės. Patikrinkite, ar veikia internetas ir inverteris, arba praneškite mums." };
  }
  if (status === "sutrikimas" || openAlarms > 0) {
    return { tone: "warn", title: "Užfiksuotas sutrikimas", text: "Pastebėjome nukrypimą jūsų elektrinės darbe. Žemiau rasite, kas nutiko." };
  }
  if (status === "gamina") return { tone: "ok", title: "Elektrinė gamina įprastai", text: "Viskas veikia taip, kaip turėtų." };
  if (status === "miega") return { tone: "idle", title: "Elektrinė ilsisi", text: "Šiuo metu nėra saulės – gamyba atsinaujins išaušus." };
  return { tone: "idle", title: "Elektrinė jungiama prie stebėsenos", text: "Gamybos duomenys atsiras, kai SGO prijungs jūsų elektrinę. Jums nieko daryti nereikia." };
}
