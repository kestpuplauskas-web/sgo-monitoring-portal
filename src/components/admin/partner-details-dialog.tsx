import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { partnerDetailsSchema, savePartnerDetails, type PartnerDetails } from "@/lib/partner-details";
import { saveOwnPartnerDetails } from "@/lib/partner-self-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const fields = [
  { key: "company", label: "Įmonės pavadinimas *", type: "text", autoComplete: "organization" },
  { key: "company_code", label: "Įmonės kodas", type: "text", autoComplete: "off" },
  { key: "vat_code", label: "PVM mokėtojo kodas", type: "text", autoComplete: "off" },
  { key: "city", label: "Miestas", type: "text", autoComplete: "address-level2" },
  { key: "address", label: "Įmonės adresas", type: "text", autoComplete: "street-address" },
  { key: "contact_name", label: "Kontaktinis asmuo", type: "text", autoComplete: "name" },
  { key: "phone", label: "Telefonas", type: "tel", autoComplete: "tel" },
  { key: "email", label: "Kontaktinis el. paštas", type: "email", autoComplete: "email" },
  { key: "accounting_email", label: "Buhalterijos el. paštas", type: "email", autoComplete: "email" },
] as const;

export function PartnerDetailsDialog({ partner, onClose, selfService = false }: { partner: PartnerDetails & { id: string }; onClose: () => void; selfService?: boolean }) {
  const [form, setForm] = useState<PartnerDetails>({ company: partner.company, company_code: partner.company_code, vat_code: partner.vat_code, contact_name: partner.contact_name, email: partner.email, accounting_email: partner.accounting_email, phone: partner.phone, city: partner.city, address: partner.address, notes: partner.notes });
  const [errors, setErrors] = useState<Partial<Record<keyof PartnerDetails, string>>>({});
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async () => { if (selfService) await saveOwnPartnerDetails(form); else await savePartnerDetails(partner.id, form); },
    onSuccess: async () => {
      await Promise.all(["partners", "partners-options", "my-partner"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
      toast.success("Rangovo rekvizitai išsaugoti");
      onClose();
    },
    onError: () => toast.error("Nepavyko išsaugoti rangovo rekvizitų. Pabandykite dar kartą."),
  });
  function validate(key?: keyof PartnerDetails) {
    const result = partnerDetailsSchema.safeParse(form);
    const next: Partial<Record<keyof PartnerDetails, string>> = {};
    if (!result.success) for (const issue of result.error.issues) {
      const field = fields.find((item) => item.key === issue.path[0]);
      if (field) next[field.key] = issue.message;
    }
    setErrors((previous) => key ? { ...previous, [key]: next[key] ?? "" } : next);
    return result.success;
  }
  function submit(event: FormEvent) { event.preventDefault(); if (validate() && !save.isPending) save.mutate(); }
  return <Dialog open onOpenChange={(value) => { if (!value && !save.isPending) onClose(); }}>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
      <DialogHeader>
        <DialogTitle>Redaguoti rangovo rekvizitus</DialogTitle>
        <DialogDescription>Kontaktinio el. pašto pakeitimas nekeičia rangovo prisijungimo adreso.</DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <fieldset disabled={save.isPending} className="grid min-w-0 gap-3">
          {fields.map((field) => <div key={field.key} className="grid gap-1.5">
            <Label htmlFor={`partner-edit-${field.key}`}>{field.label}</Label>
            <Input id={`partner-edit-${field.key}`} type={field.type} autoComplete={field.autoComplete} value={form[field.key]} required={field.key === "company"} aria-invalid={!!errors[field.key]} aria-describedby={errors[field.key] ? `partner-error-${field.key}` : undefined} onBlur={() => validate(field.key)} onChange={(event) => setForm({ ...form, [field.key]: event.target.value })} />
            {errors[field.key] || field.key === "company" || field.key === "email" ? <p id={`partner-error-${field.key}`} aria-live="polite" className="min-h-5 text-sm text-destructive">{errors[field.key] || ""}</p> : null}
          </div>)}
          {!selfService ? <div className="grid gap-1.5"><Label htmlFor="partner-edit-notes">Vidinės pastabos</Label><Textarea id="partner-edit-notes" rows={3} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div> : null}
        </fieldset>
        {save.isError ? <p role="alert" className="text-sm text-destructive">Duomenys neišsaugoti. Patikrinkite ryšį ir bandykite dar kartą.</p> : null}
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" className="h-11" onClick={onClose} disabled={save.isPending}>Atšaukti</Button>
          <Button type="submit" className="h-11" disabled={save.isPending || !form.company.trim()}>{save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{save.isPending ? "Saugoma…" : "Išsaugoti"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}