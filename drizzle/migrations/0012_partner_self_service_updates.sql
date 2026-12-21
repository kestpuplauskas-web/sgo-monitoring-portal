ALTER TABLE public.partner_service_requests ADD COLUMN invoice_number text NOT NULL DEFAULT '', ADD COLUMN invoice_amount numeric(12,2) CHECK (invoice_amount >= 0);
CREATE OR REPLACE FUNCTION public.update_my_partner_details(p_company text, p_company_code text, p_contact_name text, p_email text, p_phone text, p_city text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result uuid;
BEGIN
IF auth.uid() IS NULL OR btrim(p_company) = '' THEN RAISE EXCEPTION 'Invalid company or session'; END IF;
UPDATE public.partners SET company=btrim(p_company), company_code=btrim(p_company_code), contact_name=btrim(p_contact_name), email=btrim(p_email), phone=btrim(p_phone), city=btrim(p_city) WHERE user_id=auth.uid() AND status='aktyvus' RETURNING id INTO result;
IF result IS NULL THEN RAISE EXCEPTION 'Active partner required'; END IF;
RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.update_my_partner_details(text,text,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_my_partner_details(text,text,text,text,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.update_my_partner_work(p_id uuid, p_status text, p_invoice_number text, p_invoice_amount numeric) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result uuid;
BEGIN
IF p_status NOT IN ('nauja','vykdoma','atlikta') OR p_status IS NULL OR p_invoice_amount < 0 THEN RAISE EXCEPTION 'Invalid work values'; END IF;
UPDATE public.partner_service_requests SET status=p_status, invoice_number=btrim(coalesce(p_invoice_number,'')), invoice_amount=p_invoice_amount WHERE id=p_id AND partner_id=public.my_active_partner_id() RETURNING id INTO result;
IF result IS NULL THEN RAISE EXCEPTION 'Own work required'; END IF;
RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.update_my_partner_work(uuid,text,text,numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_my_partner_work(uuid,text,text,numeric) TO authenticated;