// Which hostname serves what. Each portal (admin panel, client self-service) lives only on its own
// subdomain with clean root URLs; every other production hostname serves (or forwards to) the public
// site on PUBLIC_HOST. Previews and localhost are left alone so the whole app stays reachable there.
export const PUBLIC_HOST = "sgo.lt";
export const ADMIN_HOST = "admin.sgo.lt";
export const CLIENT_HOST = "client.sgo.lt";
export const PUBLIC_SITE_ORIGIN = `https://${PUBLIC_HOST}`;
export const ADMIN_ORIGIN = `https://${ADMIN_HOST}`;
export const CLIENT_ORIGIN = `https://${CLIENT_HOST}`;

// Other production hostnames that only forward to the public site.
const ALIAS_HOSTS = new Set(["www.sgo.lt", "app.sgo.lt", "sgo-monitoring-portal.lovable.app"]);

type Portal = {
  host: string;
  origin: string;
  /** Internal route prefix the portal's pages live under. */
  prefix: string;
  /** Internal route served at the root of the portal's hostname. */
  home: string;
  /** First path segments served at the root of the hostname (mapped internally to prefix/segment). */
  segments: Set<string>;
};

const ADMIN_PORTAL: Portal = {
  host: ADMIN_HOST,
  origin: ADMIN_ORIGIN,
  prefix: "/admin",
  home: "/admin/prisijungimas",
  segments: new Set([
    "uzsakymai",
    "chat",
    "uzklausos",
    "klientai",
    "elektrines",
    "analitika",
    "partneriai",
    "kainodara",
    "straipsniai",
    "vartotojai",
    "integracijos",
    "slaptazodis",
  ]),
};

const CLIENT_PORTAL: Portal = {
  host: CLIENT_HOST,
  origin: CLIENT_ORIGIN,
  prefix: "/klientas",
  home: "/klientas",
  segments: new Set(["slaptazodis"]),
};

const PORTALS = [ADMIN_PORTAL, CLIENT_PORTAL];

const under = (p: string, prefix: string) => p === prefix || p.startsWith(`${prefix}/`);
const portalOfHost = (host: string) => PORTALS.find((x) => x.host === host);
const portalOfPath = (p: string) => PORTALS.find((x) => under(p, x.prefix));
// Backend endpoints must answer on every hostname (forms, chat, server functions).
const isBackendPath = (p: string) => p.startsWith("/api/") || p.startsWith("/_");

function isShortPath(portal: Portal, p: string): boolean {
  if (p === "/") return true;
  const seg = p.slice(1).split("/")[0] ?? "";
  return portal.segments.has(seg);
}

function stripPrefix(portal: Portal, path: string): string {
  if (path === portal.prefix || path === `${portal.prefix}/` || path === portal.home) return "/";
  if (path.startsWith(`${portal.prefix}/`)) return path.slice(portal.prefix.length);
  return path;
}

export const stripAdminPrefix = (path: string) => stripPrefix(ADMIN_PORTAL, path);

/** Returns the absolute URL a page request must be redirected to, or null to serve it as is. */
export function hostRedirect(url: URL, method: string): string | null {
  if (method !== "GET" && method !== "HEAD") return null;
  const host = url.hostname.toLowerCase();
  const path = url.pathname;
  if (isBackendPath(path)) return null;
  const own = portalOfHost(host);
  if (!own && host !== PUBLIC_HOST && !ALIAS_HOSTS.has(host)) return null;

  // A portal's internal path on any production hostname goes to that portal's clean URL.
  const target = portalOfPath(path);
  if (target) return target.origin + stripPrefix(target, path) + url.search;
  if (own) return isShortPath(own, path) ? null : PUBLIC_SITE_ORIGIN + path + url.search;
  if (host === PUBLIC_HOST) return null;
  return PUBLIC_SITE_ORIGIN + path + url.search;
}

/** Maps clean root URLs on a portal hostname (/, /uzsakymai, ...) to its internal routes and back. */
export const hostRewrite = {
  input: ({ url }: { url: URL }): URL => {
    const portal = portalOfHost(url.hostname.toLowerCase());
    if (!portal) return url;
    const p = url.pathname;
    if (isBackendPath(p) || portalOfPath(p)) return url;
    if (!isShortPath(portal, p)) return url;
    const next = new URL(url);
    next.pathname = p === "/" ? portal.home : `${portal.prefix}${p}`;
    return next;
  },
  output: ({ url }: { url: URL }): URL => {
    const portal = portalOfHost(url.hostname.toLowerCase());
    if (!portal || !under(url.pathname, portal.prefix)) return url;
    const next = new URL(url);
    next.pathname = stripPrefix(portal, url.pathname);
    return next;
  },
};

const onPortalHost = () => typeof window !== "undefined" && !!portalOfHost(window.location.hostname.toLowerCase());

/** Link from a portal to the public site: relative everywhere except on a portal hostname. */
export const publicSiteHref = (path = "/") => (onPortalHost() ? PUBLIC_SITE_ORIGIN + path : path);

/** Base for sign-in email links: the public host is always accepted by Auth and forwards portal paths to their hostname. */
export const authRedirectOrigin = () => (onPortalHost() ? PUBLIC_SITE_ORIGIN : window.location.origin);
