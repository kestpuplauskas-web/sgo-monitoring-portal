import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const solisConnection = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.discriminatedUnion('action', [
    z.object({ action: z.literal('status') }),
    z.object({ action: z.literal('test') }),
    z.object({ action: z.literal('save'), keyId: z.string().trim().min(1).max(500), keySecret: z.string().trim().min(1).max(2000) }),
  ]).parse(input))
  .handler(async ({ data, context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (roleError || !allowed) throw new Error('Integracijos prieinamos tik administratoriui.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    if (data.action === 'save') {
      const { encryptCredentials } = await import('./solis.server');
      const encrypted = await encryptCredentials({ keyId: data.keyId, keySecret: data.keySecret }, process.env['INVERTER_ENCRYPTION_KEY'] ?? '');
      const { error } = await supabaseAdmin.from('inverter_connections').upsert({ vendor: 'solis', encrypted_credentials: encrypted, updated_at: new Date().toISOString() });
      if (error) throw new Error('Nepavyko išsaugoti raktų. Bandykite dar kartą.');
      return { configured: true, ok: true, message: 'Solis raktai saugiai išsaugoti. Dabar galite patikrinti ryšį.' };
    }
    if (data.action === 'status') {
      const { data: row, error } = await supabaseAdmin.from('inverter_connections').select('vendor').eq('vendor', 'solis').maybeSingle();
      if (error) throw new Error('Nepavyko patikrinti išsaugojimo būsenos.');
      return { configured: !!row, ok: true, message: '' };
    }
    const { data: row, error } = await supabaseAdmin.from('inverter_connections').select('encrypted_credentials').eq('vendor', 'solis').maybeSingle();
    if (error || !row) throw new Error('Pirmiausia išsaugokite Solis raktus.');
    const { decryptCredentials, checkSolis } = await import('./solis.server');
    const credentials = await decryptCredentials(row.encrypted_credentials, process.env['INVERTER_ENCRYPTION_KEY'] ?? '');
    return { configured: true, ...await checkSolis(credentials) };
  });
