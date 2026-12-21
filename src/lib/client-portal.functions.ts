import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Auth accepts the public host; it forwards /klientas/* to the client portal hostname.
const SET_PASSWORD_URL = "https://sgo.lt/klientas/slaptazodis";

/** Staff-only: gives a registry client a self-service login (invite), or re-sends a password link. */
export const inviteClientToPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ clientId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: allowed } = await context.supabase.rpc("has_any_role", { _user_id: context.userId, _roles: ["admin", "manager"] });
    if (!allowed) throw new Error("Neturite teisės suteikti prieigos klientams");
    const { data: client, error: clientError } = await context.supabase
      .from("clients").select("id,name,email,user_id").eq("id", data.clientId).maybeSingle();
    if (clientError || !client) throw new Error("Klientas nerastas. Atnaujinkite sąrašą ir bandykite dar kartą.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let userId = client.user_id;
    let email = client.email.trim().toLowerCase();
    let invited = false;

    if (userId) {
      const { data: account } = await supabaseAdmin.auth.admin.getUserById(userId);
      email = account?.user?.email ?? email;
    } else {
      if (!email) throw new Error("Klientas neturi el. pašto adreso – pirmiausia jį įrašykite.");
      const { data: inv } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        redirectTo: SET_PASSWORD_URL,
        data: { full_name: client.name },
      });
      if (inv?.user) {
        userId = inv.user.id;
        invited = true;
      } else {
        // The address already has an account (e.g. a contractor): link it and send a password link instead.
        const { data: list } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
        userId = list?.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
        if (!userId) throw new Error("Nepavyko išsiųsti kvietimo. Patikrinkite kliento el. pašto adresą.");
      }
    }
    if (!email) throw new Error("Kliento paskyroje nėra galiojančio el. pašto adreso.");

    if (!client.user_id) {
      const { error: linkError } = await supabaseAdmin.from("clients").update({ user_id: userId }).eq("id", client.id);
      if (linkError) throw new Error("Šis el. paštas jau susietas su kito kliento paskyra.");
    }
    if (!invited) {
      const { error } = await supabaseAdmin.auth.resetPasswordForEmail(email, { redirectTo: SET_PASSWORD_URL });
      if (error) {
        if (error.status === 429) throw new Error("Laiškas neseniai jau siųstas. Palaukite kelias minutes ir bandykite dar kartą.");
        throw new Error("Nepavyko išsiųsti prisijungimo nuorodos. Bandykite dar kartą vėliau.");
      }
    }
    return { ok: true, email, invited };
  });
