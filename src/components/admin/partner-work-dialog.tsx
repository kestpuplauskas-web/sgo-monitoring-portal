import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { partnerWorkSchema, savePartnerWork } from "@/lib/partner-self-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function PartnerWorkDialog({ work, onClose }: { work: { id: string; status: string; invoice_number: string; invoice_amount: number | null }; onClose: () => void }) {
  const [form, setForm] = useState({ status: work.status, invoice_number: work.invoice_number, invoice_amount: work.invoice_amount?.toString() ?? "" });
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const save = useMutation({ mutationFn: () => savePartnerWork(work.id, partnerWorkSchema.parse(form)), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["my-partner-requests"] }); toast.success("Darbo duomenys išsaugoti"); onClose(); }, onError: () => setError("Nepavyko išsaugoti. Patikrinkite ryšį ir bandykite dar kartą.") });
  return <Dialog open onOpenChange={(open) => { if (!open && !save.isPending) onClose(); }}><DialogContent><DialogHeader><DialogTitle>Darbo eiga ir sąskaita</DialogTitle><DialogDescription>Įrašykite jau išrašytos sąskaitos duomenis. Sistema sąskaitos dokumento neišrašo.</DialogDescription></DialogHeader>
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); const result = partnerWorkSchema.safeParse(form); if (!result.success) { setError(result.error.issues[0]?.message ?? "Patikrinkite duomenis."); return; } setError(""); save.mutate(); }}>
      <div className="grid gap-1.5"><Label htmlFor="work-status">Darbo eiga</Label><Select value={form.status} onValueChange={(status) => setForm({ ...form, status })}><SelectTrigger id="work-status" className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="nauja">Naujas</SelectItem><SelectItem value="vykdoma">Vykdomas</SelectItem><SelectItem value="atlikta">Pabaigtas</SelectItem></SelectContent></Select></div>
      <div className="grid gap-1.5"><Label htmlFor="invoice-number">Sąskaitos numeris</Label><Input id="invoice-number" value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} /></div>
      <div className="grid gap-1.5"><Label htmlFor="invoice-amount">Sąskaitos suma, €</Label><Input id="invoice-amount" inputMode="decimal" value={form.invoice_amount} onChange={(e) => setForm({ ...form, invoice_amount: e.target.value })} onBlur={() => { const r = partnerWorkSchema.safeParse(form); setError(r.success ? "" : r.error.issues[0]?.message ?? "Patikrinkite duomenis."); }} /></div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-2"><Button type="button" variant="outline" className="h-11 flex-1" onClick={onClose} disabled={save.isPending}>Atšaukti</Button><Button type="submit" className="h-11 flex-1" disabled={save.isPending}>{save.isPending ? "Saugoma…" : "Išsaugoti"}</Button></div>
    </form>
  </DialogContent></Dialog>;
}