ALTER TABLE public.partner_clients ADD COLUMN origin text NOT NULL DEFAULT 'rangovas';
UPDATE public.partner_clients SET origin = 'sgo' WHERE client_id IS NOT NULL;

ALTER TABLE public.clients DROP CONSTRAINT IF EXISTS clients_email_key;
CREATE UNIQUE INDEX clients_email_unique_idx ON public.clients (email) WHERE email <> '';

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
  IF pg_trigger_depth() > 1 OR NEW.partner_id IS NULL THEN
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

    INSERT INTO public.partner_clients (partner_id, client_id, name, email, phone, city, inverter, plan_id, plan_name, status, origin)
    VALUES (NEW.partner_id, NEW.id, NEW.name, NEW.email, NEW.phone, NEW.city, NEW.inverter, _plan_id, COALESCE(_plan_name, ''), 'pateikta', 'sgo');
  END IF;

  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_client_partner() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sync_partner_client_to_registry()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _email text := lower(btrim(NEW.email));
  _cid uuid;
BEGIN
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF NEW.client_id IS NULL THEN
    IF _email <> '' THEN
      SELECT c.id INTO _cid
        FROM public.clients c
       WHERE lower(c.email) = _email
         AND (c.partner_id IS NULL OR c.partner_id = NEW.partner_id)
         AND NOT EXISTS (SELECT 1 FROM public.partner_clients pc WHERE pc.client_id = c.id)
       LIMIT 1;
      IF _cid IS NOT NULL THEN
        UPDATE public.clients SET partner_id = NEW.partner_id WHERE id = _cid AND partner_id IS NULL;
        NEW.client_id := _cid;
        RETURN NEW;
      END IF;
      -- the same e-mail already belongs to a client of another contractor (or a duplicate): leave unlinked
      IF EXISTS (SELECT 1 FROM public.clients c WHERE lower(c.email) = _email) THEN
        RETURN NEW;
      END IF;
    END IF;

    INSERT INTO public.clients (name, email, phone, city, inverter, partner_id)
    VALUES (NEW.name, _email, NEW.phone, NEW.city, NEW.inverter, NEW.partner_id)
    RETURNING id INTO _cid;
    NEW.client_id := _cid;
  ELSIF TG_OP = 'UPDATE' AND (NEW.name, NEW.email, NEW.phone, NEW.city, NEW.inverter)
        IS DISTINCT FROM (OLD.name, OLD.email, OLD.phone, OLD.city, OLD.inverter) THEN
    UPDATE public.clients c
       SET name = NEW.name, phone = NEW.phone, city = NEW.city, inverter = NEW.inverter,
           email = CASE WHEN _email <> '' AND NOT EXISTS (SELECT 1 FROM public.clients x WHERE lower(x.email) = _email AND x.id <> c.id)
                        THEN _email ELSE c.email END
     WHERE c.id = NEW.client_id;
  END IF;

  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_partner_client_to_registry() FROM public, anon, authenticated;

CREATE TRIGGER partner_clients_sync_registry
BEFORE INSERT OR UPDATE ON public.partner_clients
FOR EACH ROW EXECUTE FUNCTION public.sync_partner_client_to_registry();

CREATE OR REPLACE FUNCTION public.remove_partner_client_from_registry()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF pg_trigger_depth() = 1 AND OLD.origin = 'rangovas' AND OLD.client_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.plan_orders o WHERE o.client_id = OLD.client_id) THEN
    DELETE FROM public.clients WHERE id = OLD.client_id;
  END IF;
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.remove_partner_client_from_registry() FROM public, anon, authenticated;

CREATE TRIGGER partner_clients_remove_registry
AFTER DELETE ON public.partner_clients
FOR EACH ROW EXECUTE FUNCTION public.remove_partner_client_from_registry();

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT id FROM public.partner_clients WHERE client_id IS NULL ORDER BY created_at LOOP
    UPDATE public.partner_clients SET notes = notes WHERE id = r.id;
  END LOOP;
END $$;