import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), update: vi.fn(), eq: vi.fn(), select: vi.fn(), single: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc, from: mocks.from } }));
import { partnerClientSchema, savePartnerClient, saveOwnPartnerDetails, savePartnerWork } from "@/lib/partner-self-service";
const client = { name: "Klientas", phone: "+37060000000", city: "Kaunas", email: "", address: "Adresas", power: "4,23", inverter: "Solis", serial_no: "1234", logger_id: "logger", installed_on: "", warranty_until: "" };
describe("Partner self-service", () => {
  beforeEach(() => {
    vi.resetAllMocks(); mocks.rpc.mockResolvedValue({ data: "id", error: null });
    mocks.from.mockReturnValue({ update: mocks.update }); mocks.update.mockReturnValue({ eq: mocks.eq }); mocks.eq.mockReturnValue({ select: mocks.select }); mocks.select.mockReturnValue({ single: mocks.single }); mocks.single.mockResolvedValue({ data: { id: "client" }, error: null });
  });
  it("edits equipment and contacts without changing ownership, registry link or plan", async () => {
    await savePartnerClient("client", { ...client, partner_id: "other", client_id: "other", plan_id: "other" } as typeof client);
    expect(mocks.eq).toHaveBeenCalledWith("id", "client");
    expect(mocks.update).toHaveBeenCalledWith({ ...client, installed_on: null, warranty_until: null });
  });
  it("rejects invalid capacity and preserves a Lithuanian decimal value", () => {
    expect(partnerClientSchema.safeParse(client).success).toBe(true);
    expect(partnerClientSchema.safeParse({ ...client, power: "-2" }).success).toBe(false);
    expect(partnerClientSchema.safeParse({ ...client, power: "abc" }).success).toBe(false);
  });
  it("self details saves billing fields without sending status, user ID or internal notes", async () => {
    await saveOwnPartnerDetails({ company: "Įmonė", company_code: "1", vat_code: "LT100000000", contact_name: "Asmuo", email: "", accounting_email: "buhalterija@example.com", phone: "123", city: "Kaunas", address: "Įmonės g. 1", notes: "private" });
    expect(mocks.rpc).toHaveBeenCalledWith("update_my_partner_details_v2", { p_company: "Įmonė", p_company_code: "1", p_contact_name: "Asmuo", p_email: "", p_phone: "123", p_city: "Kaunas", p_address: "Įmonės g. 1", p_vat_code: "LT100000000", p_accounting_email: "buhalterija@example.com" });
  });
  it("rejects an invalid accounting email before saving", async () => {
    await expect(saveOwnPartnerDetails({ company: "Įmonė", company_code: "1", vat_code: "", contact_name: "Asmuo", email: "", accounting_email: "neteisingas", phone: "123", city: "Kaunas", address: "", notes: "private" })).rejects.toThrow();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("saves progress and invoice with a decimal comma", async () => {
    await savePartnerWork("work", { status: "atlikta", invoice_number: " SGO-1 ", invoice_amount: "120,50" });
    expect(mocks.rpc).toHaveBeenCalledWith("update_my_partner_work", { p_id: "work", p_status: "atlikta", p_invoice_number: "SGO-1", p_invoice_amount: 120.5 });
  });
  it("does not invent a zero amount when blank", async () => {
    await savePartnerWork("work", { status: "vykdoma", invoice_number: "", invoice_amount: "" });
    expect(mocks.rpc).toHaveBeenCalledWith("update_my_partner_work", { p_id: "work", p_status: "vykdoma", p_invoice_number: "" });
  });
  it("rejects negative amount and unknown status before saving", async () => {
    await expect(savePartnerWork("work", { status: "atlikta", invoice_number: "", invoice_amount: "-1" })).rejects.toThrow();
    await expect(savePartnerWork("work", { status: "unknown", invoice_number: "", invoice_amount: "10" } as never)).rejects.toThrow();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("reports denied writes", async () => {
    mocks.rpc.mockResolvedValue({ error: new Error("Own work required") });
    await expect(savePartnerWork("other", { status: "vykdoma", invoice_number: "", invoice_amount: "" })).rejects.toThrow("Own work required");
  });
});