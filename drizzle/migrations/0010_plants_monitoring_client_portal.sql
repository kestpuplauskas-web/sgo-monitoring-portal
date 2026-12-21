ALTER TABLE public.clients ADD COLUMN user_id uuid;
CREATE UNIQUE INDEX clients_user_id_key ON public.clients (user_id) WHERE user_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.my_client_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.clients WHERE user_id = auth.uid() LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.my_client_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_client_id() TO authenticated, service_role;

CREATE TABLE public.plants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  name text NOT NULL,
  vendor text NOT NULL DEFAULT '',
  capacity_kw numeric NOT NULL DEFAULT 0,
  city text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  inverter_model text NOT NULL DEFAULT '',
  serial_no text NOT NULL DEFAULT '',
  external_id text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'laukia',
  current_power_kw numeric,
  energy_today_kwh numeric,
  energy_month_kwh numeric,
  energy_total_kwh numeric,
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX plants_client_id_idx ON public.plants (client_id);
CREATE INDEX plants_status_idx ON public.plants (status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plants TO authenticated;
GRANT ALL ON public.plants TO service_role;
ALTER TABLE public.plants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff and owning client read plants" ON public.plants FOR SELECT TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])) OR client_id = (select public.my_client_id()));
CREATE POLICY "Staff add plants" ON public.plants FOR INSERT TO authenticated
  WITH CHECK ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])));
CREATE POLICY "Staff edit plants" ON public.plants FOR UPDATE TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])))
  WITH CHECK ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])));
CREATE POLICY "Staff remove plants" ON public.plants FOR DELETE TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])));
CREATE TRIGGER plants_touch_updated_at BEFORE UPDATE ON public.plants
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.plant_daily (
  plant_id uuid NOT NULL REFERENCES public.plants(id) ON DELETE CASCADE,
  day date NOT NULL,
  energy_kwh numeric NOT NULL DEFAULT 0,
  peak_kw numeric,
  PRIMARY KEY (plant_id, day)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plant_daily TO authenticated;
GRANT ALL ON public.plant_daily TO service_role;
ALTER TABLE public.plant_daily ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff and owning client read daily production" ON public.plant_daily FOR SELECT TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role]))
    OR plant_id IN (SELECT id FROM public.plants WHERE client_id = (select public.my_client_id())));
CREATE POLICY "Staff add daily production" ON public.plant_daily FOR INSERT TO authenticated
  WITH CHECK ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])));
CREATE POLICY "Staff edit daily production" ON public.plant_daily FOR UPDATE TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])))
  WITH CHECK ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])));
CREATE POLICY "Staff remove daily production" ON public.plant_daily FOR DELETE TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])));

CREATE TABLE public.plant_alarms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id uuid NOT NULL REFERENCES public.plants(id) ON DELETE CASCADE,
  code text NOT NULL DEFAULT '',
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  severity text NOT NULL DEFAULT 'ispejimas',
  status text NOT NULL DEFAULT 'naujas',
  started_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX plant_alarms_plant_started_idx ON public.plant_alarms (plant_id, started_at DESC);
CREATE INDEX plant_alarms_status_idx ON public.plant_alarms (status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plant_alarms TO authenticated;
GRANT ALL ON public.plant_alarms TO service_role;
ALTER TABLE public.plant_alarms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff and owning client read alarms" ON public.plant_alarms FOR SELECT TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role]))
    OR plant_id IN (SELECT id FROM public.plants WHERE client_id = (select public.my_client_id())));
CREATE POLICY "Staff add alarms" ON public.plant_alarms FOR INSERT TO authenticated
  WITH CHECK ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])));
CREATE POLICY "Staff edit alarms" ON public.plant_alarms FOR UPDATE TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])))
  WITH CHECK ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])));
CREATE POLICY "Staff remove alarms" ON public.plant_alarms FOR DELETE TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role, 'manager'::app_role])));

-- What a signed-in client may know about their own account: no internal notes.
CREATE OR REPLACE FUNCTION public.client_portal_profile()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'name', c.name,
    'email', c.email,
    'phone', c.phone,
    'city', c.city,
    'plan', COALESCE(
      (SELECT o.plan_name FROM public.plan_orders o WHERE o.client_id = c.id AND o.status <> 'atsaukta' ORDER BY o.created_at DESC LIMIT 1),
      NULLIF((SELECT pc.plan_name FROM public.partner_clients pc WHERE pc.client_id = c.id LIMIT 1), ''),
      ''),
    'partner', (SELECT jsonb_build_object('company', p.company, 'contact_name', p.contact_name, 'phone', p.phone, 'email', p.email, 'city', p.city)
                FROM public.partners p WHERE p.id = c.partner_id)
  )
  FROM public.clients c
  WHERE c.user_id = auth.uid()
  LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.client_portal_profile() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.client_portal_profile() TO authenticated, service_role;

-- A client's help request lands in the staff inquiries list.
CREATE OR REPLACE FUNCTION public.client_request_help(_plant_id uuid, _message text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c public.clients%ROWTYPE;
  p public.plants%ROWTYPE;
  msg text := btrim(COALESCE(_message, ''));
  new_id uuid;
BEGIN
  SELECT * INTO c FROM public.clients WHERE user_id = auth.uid() LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'no_client'; END IF;
  IF length(msg) < 5 OR length(msg) > 2000 THEN RAISE EXCEPTION 'bad_message'; END IF;
  IF _plant_id IS NOT NULL THEN
    SELECT * INTO p FROM public.plants WHERE id = _plant_id AND client_id = c.id;
    IF NOT FOUND THEN RAISE EXCEPTION 'bad_plant'; END IF;
  END IF;
  IF (SELECT count(*) FROM public.inquiries i WHERE i.page = '/klientas' AND i.email = c.email AND i.created_at > now() - interval '1 day') >= 10 THEN
    RAISE EXCEPTION 'too_many';
  END IF;
  INSERT INTO public.inquiries (name, email, phone, city, service, power, message, page)
  VALUES (c.name, c.email, c.phone, COALESCE(NULLIF(p.city, ''), c.city), 'Kliento savitarna',
          CASE WHEN p.id IS NULL THEN '' ELSE p.name || CASE WHEN p.capacity_kw > 0 THEN ' (' || p.capacity_kw || ' kW)' ELSE '' END END,
          msg, '/klientas')
  RETURNING id INTO new_id;
  RETURN new_id;
END
$$;
REVOKE EXECUTE ON FUNCTION public.client_request_help(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.client_request_help(uuid, text) TO authenticated, service_role;