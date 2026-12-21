import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { partnerDetailsSchema, type PartnerDetails } from "@/lib/partner-details";

export const partnerClientSchema = z.object({
  name: z.string().trim().min(1, "Įrašykite kliento vardą."),
  phone: z.string().trim().min(1, "Įrašykite telefoną."),
  email: z.string().trim().email("Įrašykite galiojantį el. paštą.").or(z.literal("")),
  city: z.string().trim().min(1, "Įrašykite miestą."),
  address: z.string().trim(), power: z.string().trim().refine((v) => !v || Number.isFinite(Number(v.replace(",", "."))) && Number(v.replace(",", ".")) > 0, "Galia turi būti teigiamas skaičius."),
  inverter: z.string().trim(), serial_no: z.string().trim(), logger_id: z.string().trim(),
  installed_on: z.string(), warranty_until: z.string(),
});
export type PartnerClientDetails = z.infer<typeof partnerClientSchema>;
export async function savePartnerClient(id: string, details: PartnerClientDetails) {
  const values = partnerClientSchema.parse(details);
  const { error } = await supabase.from("partner_clients").update({ ...values, installed_on: values.installed_on || null, warranty_until: values.warranty_until || null }).eq("id", id).select("id").single();
  if (error) throw error;
}
export async function saveOwnPartnerDetails(details: PartnerDetails) {
  const d = partnerDetailsSchema.parse(details);
  const { error } = await supabase.rpc("update_my_partner_details_v2", { p_company: d.company, p_company_code: d.company_code, p_contact_name: d.contact_name, p_email: d.email, p_phone: d.phone, p_city: d.city, p_address: d.address, p_vat_code: d.vat_code, p_accounting_email: d.accounting_email });
  if (error) throw error;
}
export const partnerWorkSchema = z.object({
  status: z.enum(["nauja", "vykdoma", "atlikta"]), invoice_number: z.string().trim().max(100),
  invoice_amount: z.string().trim().refine((v) => !v || Number.isFinite(Number(v.replace(",", "."))) && Number(v.replace(",", ".")) >= 0, "Suma negali būti neigiama ir turi būti skaičius."),
});
export type PartnerWorkDetails = z.infer<typeof partnerWorkSchema>;
export async function savePartnerWork(id: string, details: PartnerWorkDetails) {
  const d = partnerWorkSchema.parse(details);
  const { error } = await supabase.rpc("update_my_partner_work", { p_id: id, p_status: d.status, p_invoice_number: d.invoice_number, ...(d.invoice_amount ? { p_invoice_amount: Number(d.invoice_amount.replace(",", ".")) } : {}) });
  if (error) throw error;
}