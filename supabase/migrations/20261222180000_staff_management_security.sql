BEGIN;

-- 1. Add account status and first-login password requirements.
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS is_active boolean,
    ADD COLUMN IF NOT EXISTS must_change_password boolean;

UPDATE public.profiles
SET is_active = COALESCE(is_active, true),
    must_change_password = COALESCE(must_change_password, false)
WHERE is_active IS NULL
   OR must_change_password IS NULL;

ALTER TABLE public.profiles
    ALTER COLUMN is_active SET DEFAULT true,
    ALTER COLUMN is_active SET NOT NULL,
    ALTER COLUMN must_change_password SET DEFAULT false,
    ALTER COLUMN must_change_password SET NOT NULL;



-- 2. Make authorization functions respect account activation
--    and the first-login password requirement.

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'Admin'
          AND is_active = true
    );
$function$;


CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND is_active = true
          AND (
              role = 'Admin'
              OR (
                  role IN ('Manager', 'Staff')
                  AND must_change_password = false
              )
          )
    );
$function$;


CREATE OR REPLACE FUNCTION public.is_delivery_manager()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND is_active = true
          AND (
              role = 'Admin'
              OR (
                  role = 'Manager'
                  AND must_change_password = false
              )
          )
    );
$function$;

-- 3. Restrict profile visibility.
DROP POLICY IF EXISTS "staff read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "read own profile" ON public.profiles;

CREATE POLICY "read own active profile"
ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid() AND is_active = true);

CREATE POLICY "Admins read all profiles"
ON public.profiles FOR SELECT TO authenticated
USING (public.is_admin());

CREATE POLICY "Active staff read customer profiles"
ON public.profiles FOR SELECT TO authenticated
USING (
    public.is_staff()
    AND role = 'Customer'
    AND is_active = true
);

DROP POLICY IF EXISTS "update own profile" ON public.profiles;

CREATE POLICY "update own active profile"
ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid() AND is_active = true)
WITH CHECK (id = auth.uid() AND is_active = true);


-- 4. Require active Admin/Manager accounts for purchasing.
DROP POLICY IF EXISTS "Admin and Manager manage purchase orders"
ON public.purchase_orders;

CREATE POLICY "Admin and Manager manage purchase orders"
ON public.purchase_orders FOR ALL TO authenticated
USING (public.is_delivery_manager())
WITH CHECK (public.is_delivery_manager());

DROP POLICY IF EXISTS "Admin and Manager manage purchase order items"
ON public.purchase_order_items;

CREATE POLICY "Admin and Manager manage purchase order items"
ON public.purchase_order_items FOR ALL TO authenticated
USING (public.is_delivery_manager())
WITH CHECK (public.is_delivery_manager());

DROP POLICY IF EXISTS "Admin and Manager manage suppliers"
ON public.suppliers;

CREATE POLICY "Admin and Manager manage suppliers"
ON public.suppliers FOR ALL TO authenticated
USING (public.is_delivery_manager())
WITH CHECK (public.is_delivery_manager());


-- 5. Create employee audit records.
CREATE TABLE IF NOT EXISTS public.employee_audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    target_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    action text NOT NULL CHECK (
        action IN (
            'created',
            'updated',
            'activated',
            'deactivated',
            'role_changed'
        )
    ),
    before_data jsonb,
    after_data jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.employee_audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.employee_audit_logs
FROM anon, authenticated, service_role;

GRANT SELECT ON TABLE public.employee_audit_logs TO authenticated;
GRANT SELECT, INSERT ON TABLE public.employee_audit_logs TO service_role;

CREATE POLICY "Admins read employee audit logs"
ON public.employee_audit_logs FOR SELECT TO authenticated
USING (public.is_admin());


-- 6. Allow the secure server-side function to read and update profiles.
-- No DELETE privilege is granted.
GRANT SELECT, UPDATE ON TABLE public.profiles TO service_role;


-- 7. Protect the historical report without rewriting its calculations.
ALTER FUNCTION public.get_admin_historical_report()
RENAME TO get_admin_historical_report_internal;

CREATE OR REPLACE FUNCTION public.get_admin_historical_report()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'olap', 'pg_temp'
AS $function$
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.is_delivery_manager() THEN
        RAISE EXCEPTION 'Not authorized to access historical reports.'
            USING ERRCODE = '42501';
    END IF;

    RETURN public.get_admin_historical_report_internal();
END;
$function$;

REVOKE ALL ON FUNCTION public.get_admin_historical_report_internal()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.get_admin_historical_report()
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_admin_historical_report()
TO authenticated;


-- 8. Preserve the original checkout implementation internally.
-- The public wrapper checks that the signed-in customer is active.
ALTER FUNCTION public.place_online_order(jsonb, text, text, bigint)
RENAME TO place_online_order_internal;

CREATE OR REPLACE FUNCTION public.place_online_order(
    p_items jsonb,
    p_payment_method text,
    p_shipping_address text,
    p_delivery_location_id bigint
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF auth.uid() IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'Customer'
          AND is_active = true
    ) THEN
        RAISE EXCEPTION 'Only active customer accounts can place online orders.'
            USING ERRCODE = '42501';
    END IF;

    RETURN public.place_online_order_internal(
        p_items,
        p_payment_method,
        p_shipping_address,
        p_delivery_location_id
    );
END;
$function$;

-- Keep the existing three-argument checkout interface working.
CREATE OR REPLACE FUNCTION public.place_online_order(
    p_items jsonb,
    p_payment_method text,
    p_shipping_address text DEFAULT ''::text
)
RETURNS jsonb
LANGUAGE sql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT public.place_online_order(
        p_items,
        p_payment_method,
        p_shipping_address,
        NULL::bigint
    );
$function$;

REVOKE ALL ON FUNCTION public.place_online_order_internal(
    jsonb, text, text, bigint
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.place_online_order(
    jsonb, text, text, bigint
) FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.place_online_order(
    jsonb, text, text
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.place_online_order(
    jsonb, text, text, bigint
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.place_online_order(
    jsonb, text, text
) TO authenticated;


-- 9. Prevent deactivation or demotion of the last active Admin.
CREATE OR REPLACE FUNCTION public.protect_last_active_admin()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
    v_other_active_admins integer;
BEGIN
    IF OLD.role = 'Admin'
       AND OLD.is_active = true
       AND (NEW.role <> 'Admin' OR NEW.is_active = false)
    THEN
        -- Serialize simultaneous attempts to change Admin accounts.
        PERFORM pg_advisory_xact_lock(18473, 1);

        SELECT COUNT(*)
        INTO v_other_active_admins
        FROM public.profiles
        WHERE role = 'Admin'
          AND is_active = true
          AND id <> OLD.id;

        IF v_other_active_admins = 0 THEN
            RAISE EXCEPTION
                'Cannot deactivate or change the role of the last active Admin account.';
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS protect_last_active_admin_trigger
ON public.profiles;

CREATE TRIGGER protect_last_active_admin_trigger
BEFORE UPDATE OF role, is_active
ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_last_active_admin();

COMMIT;
