import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const partnerDetailsSchema = z.object({
  company: z.string().trim().min(1, "Įrašykite įmonės pavadinimą."),
  company_code: z.string().trim(),
  contact_name: z.string().trim(),
  email: z.string().trim().email("Įrašykite galiojantį el. pašto adresą.").or(z.literal("")),
  phone: z.string().trim(),
  city: z.string().trim(),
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