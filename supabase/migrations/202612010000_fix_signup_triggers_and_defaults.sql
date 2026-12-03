-- Migration: fix_signup_triggers_and_defaults
-- Fixes two issues blocking new user signups:
-- 1. public.pharmacies.subscription_tier still defaulted to 'free', which violates
--    pharmacies_subscription_tier_check (allowed: 'basic', 'pro', 'enterprise').
-- 2. Trigger role resolution used NULLIF(current_setting('role', true), ''), which
--    evaluates to the literal string 'none' when no SET ROLE is active (e.g. GoTrue
--    inserting into auth.users and firing on_auth_user_created as supabase_auth_admin).

ALTER TABLE public.pharmacies
  ALTER COLUMN subscription_tier SET DEFAULT 'basic';

CREATE OR REPLACE FUNCTION public.profiles_privilege_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  caller text;
BEGIN
  caller := COALESCE(NULLIF(NULLIF(current_setting('role', true), ''), 'none'), current_user);

  -- is_platform_admin: never user-settable.
  IF TG_OP = 'INSERT' AND NEW.is_platform_admin IS TRUE
     AND caller NOT IN ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role') THEN
    RAISE EXCEPTION 'is_platform_admin can only be set by service_role';
  END IF;
  IF TG_OP = 'UPDATE'
     AND NEW.is_platform_admin IS DISTINCT FROM OLD.is_platform_admin
     AND caller NOT IN ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role') THEN
    RAISE EXCEPTION 'is_platform_admin can only be changed by service_role';
  END IF;

  -- pharmacy_id: user may point it only at a pharmacy of which they are an
  -- active member (server actions verify this before writing; the guard is
  -- the DB-level backstop).
  IF NEW.pharmacy_id IS NOT NULL
     AND (TG_OP = 'INSERT'
          OR (TG_OP = 'UPDATE' AND NEW.pharmacy_id IS DISTINCT FROM OLD.pharmacy_id))
     AND caller NOT IN ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role') THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = auth.uid()
        AND m.pharmacy_id = NEW.pharmacy_id
        AND m.is_active
    ) THEN
      RAISE EXCEPTION 'pharmacy_id can only be set to a pharmacy of which you are an active member';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_privilege_guard ON public.profiles;
CREATE TRIGGER profiles_privilege_guard
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_privilege_guard();

CREATE OR REPLACE FUNCTION public.protect_subscription_tier()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
     AND COALESCE(NULLIF(NULLIF(current_setting('role', true), ''), 'none'), current_user)
         NOT IN ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role')
  THEN
    RAISE EXCEPTION 'subscription_tier can only be changed by service_role';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_protect_subscription_tier ON public.profiles;
CREATE TRIGGER profiles_protect_subscription_tier
  BEFORE UPDATE OF subscription_tier ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_subscription_tier();

CREATE OR REPLACE FUNCTION public.protect_pharmacies_subscription_tier()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
     AND COALESCE(NULLIF(NULLIF(current_setting('role', true), ''), 'none'), current_user)
         NOT IN ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role')
  THEN
    RAISE EXCEPTION 'subscription_tier can only be changed by service_role';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS pharmacies_protect_subscription_tier ON public.pharmacies;
CREATE TRIGGER pharmacies_protect_subscription_tier
  BEFORE UPDATE OF subscription_tier ON public.pharmacies
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_pharmacies_subscription_tier();
