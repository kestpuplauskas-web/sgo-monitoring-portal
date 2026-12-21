import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ from: vi.fn(), update: vi.fn(), eq: vi.fn(), select: vi.fn(), single: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
import { savePartnerDetails } from "@/lib/partner-details";
const details = { company: "MB Konstrima", company_code: "123456789", vat_code: "LT123456789", contact_name: "Rimas", email: "rangovas@example.com", accounting_email: "buhalterija@example.com", phone: "+37060000000", city: "Kaunas", address: "Laisvės al. 1, Kaunas", notes: "Atnaujinti rekvizitai" };
describe("Contractor details editing", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.from.mockReturnValue({ update: mocks.update });
    mocks.update.mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReturnValue({ select: mocks.select });
    mocks.select.mockReturnValue({ single: mocks.single });
    mocks.single.mockResolvedValue({ data: { id: "selected-partner" }, error: null });
  });
  it("saves the selected contractor's company name and all existing details without changing assignments or login", async () => {
    await savePartnerDetails("selected-partner", details);
    expect(mocks.from).toHaveBeenCalledWith("partners");
    expect(mocks.eq).toHaveBeenCalledWith("id", "selected-partner");
    expect(mocks.update).toHaveBeenCalledWith(details);
  });
  it("does not write an empty company name", async () => {
    await expect(savePartnerDetails("selected-partner", { ...details, company: "   " })).rejects.toThrow();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("reports denied database writes rather than claiming success", async () => {
    mocks.single.mockResolvedValue({ data: null, error: new Error("permission denied") });
    await expect(savePartnerDetails("selected-partner", details)).rejects.toThrow("permission denied");
  });
});