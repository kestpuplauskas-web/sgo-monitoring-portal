// Which hostname serves what. The admin panel lives only on ADMIN_HOST; every other
// production hostname serves (or forwards to) the public site on PUBLIC_HOST.
// Previews and localhost are left alone so the whole app stays reachable there.
export const PUBLIC_HOST = "sgo.lt";
export const ADMIN_HOST = "admin.sgo.lt";
export const PUBLIC_SITE_ORIGIN = `https://${PUBLIC_HOST}`;
export const ADMIN_ORIGIN = `https://${ADMIN_HOST}`;

// Other production hostnames that only forward to the public site.
const ALIAS_HOSTS = new Set(["www.sgo.lt", "app.sgo.lt", "client.sgo.lt", "sgo-monitoring-portal.lovable.app"]);

const isAdminPath = (p: string) => p === "/admin" || p.startsWith("/admin/");
// Backend endpoints must answer on every hostname (forms, chat, server functions).
const isBackendPath = (p: string) => p.startsWith("/api/") || p.startsWith("/_");

/** Returns the absolute URL a page request must be redirected to, or null to serve it as is. */
export function hostRedirect(url: URL, method: string): string | null {
  if (method !== "GET" && method !== "HEAD") return null;
  const host = url.hostname.toLowerCase();
  const path = url.pathname;
  if (isBackendPath(path)) return null;
  const rest = path + url.search;

  if (host === ADMIN_HOST) {
    if (isAdminPath(path)) return null;
    if (path === "/") return `${ADMIN_ORIGIN}/admin`;
    return PUBLIC_SITE_ORIGIN + rest;
  }
  if (host === PUBLIC_HOST) return isAdminPath(path) ? ADMIN_ORIGIN + rest : null;
  if (ALIAS_HOSTS.has(host)) return (isAdminPath(path) ? ADMIN_ORIGIN : PUBLIC_SITE_ORIGIN) + rest;
  return null;
}

const onAdminHost = () => typeof window !== "undefined" && window.location.hostname.toLowerCase() === ADMIN_HOST;

/** Link from the admin panel to the public site: relative everywhere except on the admin hostname. */
export const publicSiteHref = (path = "/") => (onAdminHost() ? PUBLIC_SITE_ORIGIN + path : path);

/** Base for sign-in email links: the public host is always accepted by Auth and forwards /admin to the admin hostname. */
export const authRedirectOrigin = () => (onAdminHost() ? PUBLIC_SITE_ORIGIN : window.location.origin);
