import { describe, expect, it } from "vitest";
import { hostRedirect } from "@/lib/hosts";

const r = (u: string, m = "GET") => hostRedirect(new URL(u), m);

describe("admin lives only on admin.sgo.lt", () => {
  it("sgo.lt/admin forwards to admin.sgo.lt keeping path and query", () => {
    expect(r("https://sgo.lt/admin")).toBe("https://admin.sgo.lt/admin");
    expect(r("https://sgo.lt/admin/chat?s=1")).toBe("https://admin.sgo.lt/admin/chat?s=1");
  });
  it("admin.sgo.lt opens the panel and serves it", () => {
    expect(r("https://admin.sgo.lt/")).toBe("https://admin.sgo.lt/admin");
    expect(r("https://admin.sgo.lt/admin/uzsakymai")).toBeNull();
  });
  it("public pages on admin.sgo.lt go back to sgo.lt", () => {
    expect(r("https://admin.sgo.lt/partner")).toBe("https://sgo.lt/partner");
  });
  it("public site and backend calls are untouched", () => {
    expect(r("https://sgo.lt/")).toBeNull();
    expect(r("https://sgo.lt/administracija")).toBeNull();
    expect(r("https://admin.sgo.lt/api/public/plans")).toBeNull();
    expect(r("https://admin.sgo.lt/_serverFn/abc", "POST")).toBeNull();
    expect(r("https://sgo.lt/admin", "POST")).toBeNull();
  });
  it("other hostnames forward to sgo.lt, previews stay as they are", () => {
    expect(r("https://www.sgo.lt/monitoringas")).toBe("https://sgo.lt/monitoringas");
    expect(r("https://www.sgo.lt/admin")).toBe("https://admin.sgo.lt/admin");
    expect(r("https://id-preview--15f140ca-9cf6-497d-b3f6-3489f7c89594.lovable.app/admin")).toBeNull();
    expect(r("http://localhost:8080/admin")).toBeNull();
  });
});
