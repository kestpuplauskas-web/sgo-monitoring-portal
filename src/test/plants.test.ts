import { describe, expect, it } from "vitest";
import { canAccess } from "@/lib/admin-roles";
import { clientHeadline, formatEnergy, isAlarmOpen } from "@/lib/plants";

describe("plant status shown to the owner", () => {
  it("a producing plant with no open alarms is reported as normal", () => {
    expect(clientHeadline("gamina", 0).tone).toBe("ok");
  });
  it("an open alarm outranks a producing status", () => {
    expect(clientHeadline("gamina", 1).tone).toBe("warn");
    expect(clientHeadline("sutrikimas", 0).tone).toBe("warn");
  });
  it("a silent plant is the most severe state", () => {
    expect(clientHeadline("neatsako", 3).tone).toBe("bad");
  });
  it("a plant without data yet is neutral, not an error", () => {
    expect(clientHeadline("laukia", 0).tone).toBe("idle");
  });
  it("only resolved alarms stop counting as open", () => {
    expect(isAlarmOpen("naujas")).toBe(true);
    expect(isAlarmOpen("sprendziamas")).toBe(true);
    expect(isAlarmOpen("issprestas")).toBe(false);
  });
  it("large totals switch to MWh", () => {
    expect(formatEnergy(12_500)).toContain("MWh");
    expect(formatEnergy(42)).toContain("kWh");
    expect(formatEnergy(null)).toBe("—");
  });
});

describe("plant monitoring access", () => {
  it("admins and managers see plants, editors and partners do not", () => {
    expect(canAccess(["admin"], "plants")).toBe(true);
    expect(canAccess(["manager"], "plants")).toBe(true);
    expect(canAccess(["editor"], "plants")).toBe(false);
    expect(canAccess(["partner"], "plants")).toBe(false);
  });
});
