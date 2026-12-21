import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const partnerDetailsSchema = z.object({
  company: z.string().trim().min(1, "Įrašykite įmonės pavadinimą."),
  company_code: z.string().trim(),
  vat_code: z.string().trim().max(50, "PVM mokėtojo kodas negali būti ilgesnis nei 50 simbolių."),
  contact_name: z.string().trim(),
  email: z.string().trim().email("Įrašykite galiojantį el. pašto adresą.").or(z.literal("")),
  accounting_email: z.string().trim().max(255, "Buhalterijos el. paštas negali būti ilgesnis nei 255 simbolių.").email("Įrašykite galiojantį buhalterijos el. pašto adresą.").or(z.literal("")),
  phone: z.string().trim(),
  city: z.string().trim(),
  address: z.string().trim().max(300, "Adresas negali būti ilgesnis nei 300 simbolių."),
  notes: z.string().trim(),
});
export type PartnerDetails = z.infer<typeof partnerDetailsSchema>;

export async function savePartnerDetails(id: string, details: PartnerDetails) {
  const values = partnerDetailsSchema.parse(details);
  const { data, error } = await supabase.from("partners").update(values).eq("id", id).select("id").single();
  if (error) throw error;
  if (!data) throw new Error("Rangovo duomenys nebuvo išsaugoti.");
  return data;
}