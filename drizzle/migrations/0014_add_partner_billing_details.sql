ALTER TABLE public.partners
  ADD COLUMN address text NOT NULL DEFAULT '',
  ADD COLUMN vat_code text NOT NULL DEFAULT '',
  ADD COLUMN accounting_email text NOT NULL DEFAULT '';

CREATE FUNCTION public.update_my_partner_details_v2(
  p_company text,
  p_company_code text,
  p_contact_name text,
  p_email text,
  p_phone text,
  p_city text,
  p_address text,
  p_vat_code text,
  p_accounting_email text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE result uuid;
BEGIN
  IF auth.uid() IS NULL OR btrim(p_company) = '' THEN
    RAISE EXCEPTION 'Invalid company or session';
  END IF;
  IF char_length(p_address) > 300 OR char_length(p_vat_code) > 50 OR char_length(p_accounting_email) > 255 THEN
    RAISE EXCEPTION 'Invalid partner details';
  END IF;
  IF btrim(p_accounting_email) <> '' AND btrim(p_accounting_email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$' THEN
    RAISE EXCEPTION 'Invalid accounting email';
  END IF;

  UPDATE public.partners
  SET company = btrim(p_company),
      company_code = btrim(p_company_code),
      contact_name = btrim(p_contact_name),
      email = btrim(p_email),
      phone = btrim(p_phone),
      city = btrim(p_city),
      address = btrim(p_address),
      vat_code = btrim(p_vat_code),
      accounting_email = btrim(p_accounting_email)
  WHERE user_id = auth.uid() AND status = 'aktyvus'
  RETURNING id INTO result;

  IF result IS NULL THEN
    RAISE EXCEPTION 'Active partner required';
  END IF;
  RETURN result;
END
$$;

REVOKE ALL ON FUNCTION public.update_my_partner_details_v2(text,text,text,text,text,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_my_partner_details_v2(text,text,text,text,text,text,text,text,text) TO authenticated;

COMMENT ON FUNCTION public.update_my_partner_details(text,text,text,text,text,text) IS 'DEPRECATED: replaced by update_my_partner_details_v2 with company address, VAT code and accounting email.';