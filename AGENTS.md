<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- The sgo.lt public website is the original static HTML/CSS/JS kept in public/; routes /, /monitoringas, /diagnostika, /servisas only serve those files, so edit the HTML in public/ to change the site.
- Hostname routing is decided once in src/lib/hosts.ts (hostRedirect as request middleware + adminRewrite on the router): on the admin hostname, / serves login and short /<section> paths map to internal /admin/* routes, while other production hostnames forward to the public one and previews/localhost stay untouched; admin links to the public site use publicSiteHref and auth email links use authRedirectOrigin.
- The admin panel lives under src/routes/_authenticated/admin.* (client-only, gated to /admin/prisijungimas); section access per role is defined once in src/lib/admin-roles.ts so menu and pages stay consistent.
- The static site talks to the backend only through /api/public/plans, /api/public/orders and /api/public/track, so plan prices, orders and analytics stay in the database while the HTML stays static.
- Roles live in public.user_roles (admin/manager/editor) enforced by RLS via has_any_role; the first account ever created becomes admin automatically.
- Classify password-update errors in a browser-safe helper so weak-password rejections never masquerade as expired invitations; preserve hosted password security checks.
- Admin navigation uses the same role-filtered links in the desktop sidebar and mobile drawer; mobile order/client cards share the existing queries and dialogs to avoid behavioral divergence.
- Mount the static site's plan-order modal directly under body so section stacking contexts cannot place navigation above its controls.
- Site chat (public/chat-widget.js) talks only to /api/public/chat with a per-session secret token; staff read/reply via RLS-protected chat_sessions/chat_messages with realtime, so visitors never touch tables directly.
- Partners (contractors) live in public.partners + public.partner_clients; self-signup at /partner sets signup_as=partner metadata and an auth.users trigger creates a 'laukiama' partner + partner role, so only staff-approved ('aktyvus') partners can manage clients via RLS (my_active_partner_id).
- Server-sent emails link to https://sgo.lt, never the request origin, so links never point at preview/localhost hosts.
- Administrator password reminders resolve the selected partner’s auth account server-side; partner self-service recovery uses Auth’s public recovery flow with a non-enumerating response. Both return to public /reset-password.
- public.clients is the single client registry: database triggers mirror both ways (staff-assigned clients into partner_clients, contractor-added partner_clients into clients, linked by client_id; partner_clients.origin says who added it), so the portal and registry never diverge and RLS stays unchanged.
- clients.email is unique only when non-empty (contractor-added clients may have none), so look a client up by email and insert/update instead of upserting on conflict.
- Contractor details edits update only existing business/contact fields through the RLS-protected browser client and invalidate partner lists; login accounts and client assignments stay unchanged.
- Plant monitoring lives in public.plants / plant_daily / plant_alarms (staff manage, the owning client reads via my_client_id()); shared vocabulary is in src/lib/plants.ts and shared views in src/components/plants so the admin section and the client portal never diverge.
- Inverter credentials are AES-GCM encrypted with INVERTER_ENCRYPTION_KEY in a service-only table; server functions verify the admin role before access and never return credentials or provider response bodies.
- The client self-service portal is the /klientas routes served at the root of the client hostname (a second portal in src/lib/hosts.ts); a client is a clients row linked by user_id, and the portal reads account, plan and contractor details only through security-definer functions so internal staff notes are never exposed. The administrator preview reuses ClientPortal with a selected-client filter and a server-verified admin-only profile projection; it never changes sessions or sends help requests.

- Partner self-service company and work writes use narrowly scoped database functions that derive ownership from auth.uid()/my_active_partner_id(); they cannot change account links, partner status or internal notes.
