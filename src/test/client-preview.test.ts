import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), selections: [] as string[], filters: [] as [string, unknown][], results: {} as Record<string, unknown> }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = { middleware: () => builder, inputValidator: () => builder, handler: (handler: unknown) => handler };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { getClientPortalPreview } from "@/lib/client-portal.functions";

const clientId = "b7b1dc3e-7c70-4078-8193-59825ce01c05";
const handler = getClientPortalPreview as unknown as (input: {
  data: { clientId: string }; context: { userId: string; supabase: { rpc: typeof mocks.rpc; from: typeof mocks.from } };
}) => Promise<{ name: string; plan: string; partner: unknown }>;
const run = () => handler({ data: { clientId }, context: { userId: "admin", supabase: mocks } });

describe("Read-only administrator client preview", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.selections.length = 0;
    mocks.filters.length = 0;
    mocks.results = {
      clients: { data: { id: clientId, name: "Klientas", email: "", phone: "", city: "", partner_id: "partner-id" }, error: null },
      partners: { data: { company: "Rangovas" }, error: null },
      plan_orders: { data: { plan_name: "SGO Saugumas" }, error: null },
      partner_clients: { data: { plan_name: "SGO Startas" }, error: null },
    };
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    mocks.from.mockImplementation((table: string) => {
      const builder = {
        select: (columns: string) => { mocks.selections.push(columns); return builder; },
        eq: (column: string, value: unknown) => { mocks.filters.push([column, value]); return builder; },
        neq: (column: string, value: unknown) => { mocks.filters.push([column, value]); return builder; },
        order: vi.fn(() => builder), limit: vi.fn(() => builder),
        maybeSingle: () => Promise.resolve(mocks.results[table]),
      };
      return builder;
    });
  });
  it("rejects non-administrators before reading client data", async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    await expect(run()).rejects.toThrow("tik administratoriui");
    expect(mocks.rpc).toHaveBeenCalledWith("has_role", { _user_id: "admin", _role: "admin" });
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("fails closed when the role check fails", async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: { message: "failure" } });
    await expect(run()).rejects.toThrow("tik administratoriui");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("scopes every read to the selected client and omits internal fields", async () => {
    const result = await run();
    expect(mocks.filters).toContainEqual(["id", clientId]);
    expect(mocks.filters.filter(([column]) => column === "client_id")).toEqual([["client_id", clientId], ["client_id", clientId]]);
    expect(mocks.selections).not.toContain("*");
    expect(mocks.selections.join()).not.toMatch(/notes|user_id/);
    expect(result).not.toHaveProperty("id");
    expect(result.plan).toBe("SGO Saugumas");
    expect(mocks.filters).toContainEqual(["status", "atsaukta"]);
  });
  it("uses the contractor plan when there is no non-cancelled order", async () => {
    mocks.results["plan_orders"] = { data: null, error: null };
    expect((await run()).plan).toBe("SGO Startas");
  });
  it("does not preview an absent client", async () => {
    mocks.results["clients"] = { data: null, error: null };
    await expect(run()).rejects.toThrow("Klientas nerastas");
    expect(mocks.from).toHaveBeenCalledTimes(1);
  });
  it("does not present partial data as a successful preview", async () => {
    mocks.results["partners"] = { data: null, error: { message: "failure" } };
    await expect(run()).rejects.toThrow("Nepavyko įkelti");
  });
});