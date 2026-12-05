-- Return invited role from validate_invitation so technicians and relief staff
-- receive their invited role on signup.
DROP FUNCTION IF EXISTS public.validate_invitation(text);

CREATE OR REPLACE FUNCTION public.validate_invitation(p_token text)
RETURNS TABLE (
  pharmacy_id uuid,
  email text,
  role text,
  expires_at timestamptz,
  accepted_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT i.pharmacy_id, i.email, i.role, i.expires_at, i.accepted_at
  FROM public.invitations i
  WHERE i.token = p_token
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.validate_invitation(text) TO anon, authenticated;
