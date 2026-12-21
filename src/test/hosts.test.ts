import { describe, expect, it } from "vitest";
import { hostRewrite, hostRedirect } from "@/lib/hosts";

const r = (u: string, m = "GET") => hostRedirect(new URL(u), m);
const rwIn = (u: string) => hostRewrite.input({ url: new URL(u) }).pathname;
const rwOut = (u: string) => hostRewrite.output({ url: new URL(u) }).pathname;

describe("admin lives only on admin.sgo.lt", () => {
  it("sgo.lt/admin forwards to clean admin.sgo.lt URLs keeping query", () => {
    expect(r("https://sgo.lt/admin")).toBe("https://admin.sgo.lt/");
    expect(r("https://sgo.lt/admin/prisijungimas")).toBe("https://admin.sgo.lt/");
    expect(r("https://sgo.lt/admin/chat?s=1")).toBe("https://admin.sgo.lt/chat?s=1");
    expect(r("https://sgo.lt/admin/slaptazodis")).toBe("https://admin.sgo.lt/slaptazodis");
  });
  it("admin.sgo.lt serves login at / and short panel paths, redirecting legacy /admin/*", () => {
    expect(r("https://admin.sgo.lt/")).toBeNull();
    expect(r("https://admin.sgo.lt/uzsakymai")).toBeNull();
    expect(r("https://admin.sgo.lt/straipsniai/123")).toBeNull();
    expect(r("https://admin.sgo.lt/admin")).toBe("https://admin.sgo.lt/");
    expect(r("https://admin.sgo.lt/admin/prisijungimas")).toBe("https://admin.sgo.lt/");
    expect(r("https://admin.sgo.lt/admin/uzsakymai")).toBe("https://admin.sgo.lt/uzsakymai");
  });
  it("public pages on admin.sgo.lt go back to sgo.lt", () => {
    expect(r("https://admin.sgo.lt/partner")).toBe("https://sgo.lt/partner");
    expect(r("https://admin.sgo.lt/monitoringas")).toBe("https://sgo.lt/monitoringas");
  });
  it("public site and backend calls are untouched", () => {
    expect(r("https://sgo.lt/")).toBeNull();
    expect(r("https://sgo.lt/straipsniai")).toBeNull();
    expect(r("https://sgo.lt/administracija")).toBeNull();
    expect(r("https://admin.sgo.lt/api/public/plans")).toBeNull();
    expect(r("https://admin.sgo.lt/_serverFn/abc", "POST")).toBeNull();
    expect(r("https://sgo.lt/admin", "POST")).toBeNull();
  });
  it("other hostnames forward to sgo.lt, previews stay as they are", () => {
    expect(r("https://www.sgo.lt/monitoringas")).toBe("https://sgo.lt/monitoringas");
    expect(r("https://www.sgo.lt/admin")).toBe("https://admin.sgo.lt/");
    expect(r("https://id-preview--15f140ca-9cf6-497d-b3f6-3489f7c89594.lovable.app/admin")).toBeNull();
    expect(r("http://localhost:8080/admin")).toBeNull();
  });
  it("hostRewrite maps root and short paths on admin.sgo.lt without touching other hosts", () => {
    expect(rwIn("https://admin.sgo.lt/")).toBe("/admin/prisijungimas");
    expect(rwIn("https://admin.sgo.lt/uzsakymai")).toBe("/admin/uzsakymai");
    expect(rwIn("https://admin.sgo.lt/straipsniai/42")).toBe("/admin/straipsniai/42");
    expect(rwOut("https://admin.sgo.lt/admin/prisijungimas")).toBe("/");
    expect(rwOut("https://admin.sgo.lt/admin/uzsakymai")).toBe("/uzsakymai");
    expect(rwOut("https://admin.sgo.lt/admin/straipsniai/42")).toBe("/straipsniai/42");
    expect(rwIn("https://sgo.lt/")).toBe("/");
    expect(rwIn("https://sgo.lt/straipsniai")).toBe("/straipsniai");
    expect(rwOut("http://localhost:8080/admin/prisijungimas")).toBe("/admin/prisijungimas");
  });
  it("client self-service lives only on client.sgo.lt with clean URLs", () => {
    expect(r("https://sgo.lt/klientas")).toBe("https://client.sgo.lt/");
    expect(r("https://sgo.lt/klientas/slaptazodis?x=1")).toBe("https://client.sgo.lt/slaptazodis?x=1");
    expect(r("https://www.sgo.lt/klientas")).toBe("https://client.sgo.lt/");
    expect(r("https://admin.sgo.lt/klientas")).toBe("https://client.sgo.lt/");
    expect(r("https://client.sgo.lt/")).toBeNull();
    expect(r("https://client.sgo.lt/slaptazodis")).toBeNull();
    expect(r("https://client.sgo.lt/klientas")).toBe("https://client.sgo.lt/");
    expect(r("https://client.sgo.lt/admin/uzsakymai")).toBe("https://admin.sgo.lt/uzsakymai");
    expect(r("https://client.sgo.lt/uzsakymai")).toBe("https://sgo.lt/uzsakymai");
    expect(r("https://client.sgo.lt/monitoringas")).toBe("https://sgo.lt/monitoringas");
    expect(r("https://client.sgo.lt/api/public/plans")).toBeNull();
    expect(r("https://sgo.lt/klientai")).toBeNull();
    expect(r("http://localhost:8080/klientas")).toBeNull();
  });
  it("hostRewrite serves the client portal at the root of client.sgo.lt", () => {
    expect(rwIn("https://client.sgo.lt/")).toBe("/klientas");
    expect(rwIn("https://client.sgo.lt/slaptazodis")).toBe("/klientas/slaptazodis");
    expect(rwOut("https://client.sgo.lt/klientas")).toBe("/");
    expect(rwOut("https://client.sgo.lt/klientas/slaptazodis")).toBe("/slaptazodis");
    expect(rwIn("https://admin.sgo.lt/elektrines")).toBe("/admin/elektrines");
    expect(rwOut("http://localhost:8080/klientas")).toBe("/klientas");
  });
});
