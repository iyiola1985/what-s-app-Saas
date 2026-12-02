CREATE OR REPLACE FUNCTION public.chatflow_current_org_id() RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.current_org_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION public.chatflow_current_user_id() RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid
$$;

DO $$
DECLARE
  tenant_table text;
BEGIN
  FOREACH tenant_table IN ARRAY ARRAY[
    'organization_members',
    'invitations',
    'subscriptions',
    'usage_records',
    'oauth_connections',
    'whatsapp_accounts',
    'whatsapp_phone_numbers',
    'contacts',
    'contact_lists',
    'contact_list_members',
    'conversations',
    'messages',
    'message_templates',
    'campaigns',
    'campaign_recipients',
    'agents',
    'conversation_assignments',
    'automations',
    'automation_executions',
    'api_keys',
    'webhook_endpoints',
    'webhook_deliveries',
    'message_jobs',
    'audit_logs',
    'invoices',
    'payments'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tenant_table);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tenant_table);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', tenant_table);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I USING (organization_id = public.chatflow_current_org_id()) WITH CHECK (organization_id = public.chatflow_current_org_id())',
      tenant_table
    );
  END LOOP;
END $$;

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS organization_access ON organizations;
CREATE POLICY organization_access ON organizations
  USING (
    id = public.chatflow_current_org_id()
    OR EXISTS (
      SELECT 1
      FROM organization_members member
      WHERE member.organization_id = organizations.id
        AND member.user_id = public.chatflow_current_user_id()
    )
  )
  WITH CHECK (true);

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS profile_self ON user_profiles;
CREATE POLICY profile_self ON user_profiles
  USING (id = public.chatflow_current_user_id())
  WITH CHECK (id = public.chatflow_current_user_id());

ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS plans_read ON plans;
CREATE POLICY plans_read ON plans FOR SELECT USING (true);

CREATE OR REPLACE FUNCTION public.chatflow_protect_platform_role() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user = 'chatflow_app' AND NEW.platform_role IS DISTINCT FROM OLD.platform_role THEN
    RAISE EXCEPTION 'platform role cannot be changed by the application role';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_platform_role ON user_profiles;
CREATE TRIGGER protect_platform_role
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.chatflow_protect_platform_role();

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chatflow_app') THEN
    CREATE ROLE chatflow_app NOLOGIN NOBYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO chatflow_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO chatflow_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO chatflow_app;
GRANT EXECUTE ON FUNCTION public.chatflow_current_org_id() TO chatflow_app;
GRANT EXECUTE ON FUNCTION public.chatflow_current_user_id() TO chatflow_app;
GRANT chatflow_app TO CURRENT_USER;
