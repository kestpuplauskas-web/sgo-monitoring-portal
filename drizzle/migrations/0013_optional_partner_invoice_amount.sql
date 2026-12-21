CREATE OR REPLACE FUNCTION public.update_my_partner_work(p_id uuid, p_status text, p_invoice_number text, p_invoice_amount numeric DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result uuid;
BEGIN
IF p_status NOT IN ('nauja','vykdoma','atlikta') OR p_status IS NULL OR p_invoice_amount < 0 THEN RAISE EXCEPTION 'Invalid work values'; END IF;
UPDATE public.partner_service_requests SET status=p_status, invoice_number=btrim(coalesce(p_invoice_number,'')), invoice_amount=p_invoice_amount WHERE id=p_id AND partner_id=public.my_active_partner_id() RETURNING id INTO result;
IF result IS NULL THEN RAISE EXCEPTION 'Own work required'; END IF;
RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.update_my_partner_work(uuid,text,text,numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_my_partner_work(uuid,text,text,numeric) TO authenticated;