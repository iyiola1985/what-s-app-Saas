-- The application runtime role must not bypass row-level security.
-- Its password is set outside this migration and is not stored in git.
ALTER ROLE chatflow_app WITH LOGIN;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO chatflow_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO chatflow_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO chatflow_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO chatflow_app;

-- A signed-in user can see their own memberships before an organisation is selected.
DROP POLICY IF EXISTS member_self ON organization_members;
CREATE POLICY member_self ON organization_members
  FOR SELECT
  USING (user_id = public.chatflow_current_user_id());

-- Organisation writes must name the organisation already bound to this transaction.
DROP POLICY IF EXISTS organization_access ON organizations;
CREATE POLICY organization_select ON organizations
  FOR SELECT
  USING (
    id = public.chatflow_current_org_id()
    OR EXISTS (
      SELECT 1
      FROM organization_members member
      WHERE member.organization_id = organizations.id
        AND member.user_id = public.chatflow_current_user_id()
    )
  );
CREATE POLICY organization_insert ON organizations
  FOR INSERT
  WITH CHECK (id = public.chatflow_current_org_id());
CREATE POLICY organization_update ON organizations
  FOR UPDATE
  USING (id = public.chatflow_current_org_id())
  WITH CHECK (id = public.chatflow_current_org_id());
CREATE POLICY organization_delete ON organizations
  FOR DELETE
  USING (id = public.chatflow_current_org_id());

-- Team and campaign screens need the names of people in the active organisation.
DROP POLICY IF EXISTS profile_org_peer ON user_profiles;
CREATE POLICY profile_org_peer ON user_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM organization_members mine
      JOIN organization_members theirs
        ON theirs.organization_id = mine.organization_id
      WHERE mine.user_id = public.chatflow_current_user_id()
        AND theirs.user_id = user_profiles.id
        AND mine.organization_id = public.chatflow_current_org_id()
    )
  );

-- Narrow lookups that must cross organisations. They are not granted to the browser API roles.
CREATE OR REPLACE FUNCTION public.chatflow_slug_taken(candidate text) RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.organizations WHERE slug = candidate);
$$;

CREATE OR REPLACE FUNCTION public.chatflow_profile_id_for_email(candidate text) RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.user_profiles WHERE lower(email) = lower(candidate) AND deleted_at IS NULL LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.chatflow_api_key_by_hash(candidate text)
RETURNS TABLE (
  id uuid,
  organization_id uuid,
  scopes text[],
  revoked_at timestamptz,
  created_by_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, organization_id, scopes, revoked_at, created_by_id
  FROM public.api_keys
  WHERE key_hash = candidate
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.chatflow_invitation_by_token(candidate text)
RETURNS TABLE (
  id uuid,
  organization_id uuid,
  email text,
  role member_role,
  status invitation_status,
  expires_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, organization_id, email, role, status, expires_at
  FROM public.invitations
  WHERE token_hash = candidate
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.chatflow_phone_route(candidate text)
RETURNS TABLE (
  organization_id uuid,
  phone_row_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id, id
  FROM public.whatsapp_phone_numbers
  WHERE phone_number_id = candidate
  LIMIT 1;
$$;

DO $$
DECLARE
  fn text;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'public.chatflow_slug_taken(text)',
    'public.chatflow_profile_id_for_email(text)',
    'public.chatflow_api_key_by_hash(text)',
    'public.chatflow_invitation_by_token(text)',
    'public.chatflow_phone_route(text)'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', fn);
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon', fn);
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO chatflow_app', fn);
  END LOOP;
END $$;
