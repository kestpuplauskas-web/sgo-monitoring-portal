ALTER TABLE public.clients ADD COLUMN partner_id uuid REFERENCES public.partners(id) ON DELETE SET NULL;
ALTER TABLE public.partner_clients ADD COLUMN client_id uuid UNIQUE REFERENCES public.clients(id) ON DELETE SET NULL;
CREATE INDEX clients_partner_id_idx ON public.clients(partner_id);

CREATE OR REPLACE FUNCTION public.sync_client_partner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _plan_id uuid;
  _plan_name text;
BEGIN
  IF NEW.partner_id IS NULL THEN
    RETURN NEW;
  END IF;

  UPDATE public.partner_clients
     SET partner_id = NEW.partner_id, name = NEW.name, email = NEW.email,
         phone = NEW.phone, city = NEW.city, inverter = NEW.inverter
   WHERE client_id = NEW.id;

  IF NOT FOUND THEN
    SELECT o.plan_id, o.plan_name INTO _plan_id, _plan_name
      FROM public.plan_orders o
     WHERE o.client_id = NEW.id
     ORDER BY o.created_at DESC
     LIMIT 1;

    INSERT INTO public.partner_clients (partner_id, client_id, name, email, phone, city, inverter, plan_id, plan_name, status)
    VALUES (NEW.partner_id, NEW.id, NEW.name, NEW.email, NEW.phone, NEW.city, NEW.inverter, _plan_id, COALESCE(_plan_name, ''), 'pateikta');
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_client_partner() FROM public, anon, authenticated;

CREATE TRIGGER clients_sync_partner
AFTER INSERT OR UPDATE OF partner_id, name, email, phone, city, inverter ON public.clients
FOR EACH ROW EXECUTE FUNCTION public.sync_client_partner();