-- ============================================================================
-- OCP AIMS Incident Management System (Phase 1)
-- Enforces strict Row-Level Security (RLS) on all tables, structural
-- separation between NIDR-exportable core fields (public.incidents) and
-- local-only operational fields (public.incident_local_details), and
-- append-only revision + audit logging.
-- ============================================================================

-- 1. Extend role constraints on pharmacy_members and invitations (if present)
--    to allow registered pharmacy technicians and optional relief accounts.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.pharmacy_members'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE public.pharmacy_members DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;

  ALTER TABLE public.pharmacy_members
    ADD CONSTRAINT pharmacy_members_role_check
    CHECK (role IN ('owner', 'pharmacist', 'technician', 'relief'));

  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.invitations'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE public.invitations DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;

  ALTER TABLE public.invitations
    ADD CONSTRAINT invitations_role_check
    CHECK (role IN ('owner', 'pharmacist', 'technician', 'relief', 'platform_admin'));
END $$;

-- 2. NIDR-exportable core incidents & near misses
CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_export_id UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  pharmacy_id UUID NOT NULL REFERENCES public.pharmacies(id) ON DELETE RESTRICT,
  event_kind TEXT NOT NULL CHECK (event_kind IN ('incident', 'near_miss')),
  incident_date DATE NOT NULL,
  incident_time TIME NOT NULL,
  patient_dob DATE,
  patient_age_range TEXT,
  patient_gender TEXT NOT NULL,
  incident_type TEXT NOT NULL,
  discovered_by_role TEXT NOT NULL,
  prescriber_role TEXT NOT NULL,
  stages_involved TEXT[] NOT NULL,
  medications JSONB NOT NULL DEFAULT '[]'::jsonb,
  route_of_administration TEXT NOT NULL,
  associated_factors TEXT[] NOT NULL,
  degree_of_harm TEXT,
  description TEXT NOT NULL,
  contributing_factors JSONB NOT NULL DEFAULT '{}'::jsonb,
  actions_taken TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  updated_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT incidents_patient_dob_or_age_check
    CHECK (patient_dob IS NOT NULL OR patient_age_range IS NOT NULL),
  CONSTRAINT incidents_harm_by_kind_check
    CHECK (
      (event_kind = 'near_miss' AND degree_of_harm IS NULL)
      OR (event_kind = 'incident' AND degree_of_harm IS NOT NULL)
    ),
  CONSTRAINT incidents_stages_nonempty_check
    CHECK (cardinality(stages_involved) >= 1),
  CONSTRAINT incidents_associated_factors_nonempty_check
    CHECK (cardinality(associated_factors) >= 1)
);

CREATE INDEX IF NOT EXISTS idx_incidents_pharmacy_created
  ON public.incidents (pharmacy_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_pharmacy_date
  ON public.incidents (pharmacy_id, incident_date DESC);

-- 3. Local-only incident operational details & relief attribution (never exported to NIDR)
CREATE TABLE IF NOT EXISTS public.incident_local_details (
  incident_id UUID PRIMARY KEY REFERENCES public.incidents(id) ON DELETE CASCADE,
  pharmacy_id UUID NOT NULL REFERENCES public.pharmacies(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'closed')),
  local_reference_code TEXT NOT NULL DEFAULT '',
  internal_notes TEXT NOT NULL DEFAULT '',
  staff_debrief_notes TEXT NOT NULL DEFAULT '',
  is_relief_entry BOOLEAN NOT NULL DEFAULT FALSE,
  relief_staff_name TEXT NOT NULL DEFAULT '',
  relief_staff_role TEXT NOT NULL DEFAULT '',
  relief_staff_license TEXT NOT NULL DEFAULT '',
  updated_by UUID NOT NULL REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_local_details_pharmacy
  ON public.incident_local_details (pharmacy_id, status);

-- 4. Append-only revision history per incident
CREATE TABLE IF NOT EXISTS public.incident_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  pharmacy_id UUID NOT NULL REFERENCES public.pharmacies(id) ON DELETE RESTRICT,
  actor_id UUID NOT NULL REFERENCES auth.users(id),
  action TEXT NOT NULL CHECK (action IN ('created', 'updated')),
  changed_fields TEXT[] NOT NULL DEFAULT '{}'::text[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_revisions_incident
  ON public.incident_revisions (incident_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incident_revisions_pharmacy
  ON public.incident_revisions (pharmacy_id, created_at DESC);

-- 5. Biennial Safety Self-Assessments (ISMP MSSA & Pharmapod PSSA)
CREATE TABLE IF NOT EXISTS public.safety_self_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_id UUID NOT NULL REFERENCES public.pharmacies(id) ON DELETE RESTRICT,
  tool TEXT NOT NULL CHECK (tool IN ('ismp_mssa', 'pharmapod_pssa')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('in_progress', 'completed')),
  completed_date DATE,
  next_due_date DATE,
  external_reference TEXT NOT NULL DEFAULT '',
  findings_summary TEXT NOT NULL DEFAULT '',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  updated_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ssa_pharmacy_due
  ON public.safety_self_assessments (pharmacy_id, next_due_date DESC);

-- 6. CQI Action Plans & Incident links
CREATE TABLE IF NOT EXISTS public.cqi_action_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_id UUID NOT NULL REFERENCES public.pharmacies(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  root_cause_summary TEXT NOT NULL DEFAULT '',
  assigned_to UUID REFERENCES auth.users(id),
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'verified')),
  verification_notes TEXT NOT NULL DEFAULT '',
  linked_ssa_id UUID REFERENCES public.safety_self_assessments(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  updated_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cqi_action_plans_pharmacy
  ON public.cqi_action_plans (pharmacy_id, status, due_date);

CREATE TABLE IF NOT EXISTS public.cqi_action_plan_incidents (
  plan_id UUID NOT NULL REFERENCES public.cqi_action_plans(id) ON DELETE CASCADE,
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  PRIMARY KEY (plan_id, incident_id)
);

CREATE INDEX IF NOT EXISTS idx_cqi_plan_incidents_incident
  ON public.cqi_action_plan_incidents (incident_id);

-- 7. Quarterly CQI Meetings & Reviewed Event links
CREATE TABLE IF NOT EXISTS public.cqi_meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_id UUID NOT NULL REFERENCES public.pharmacies(id) ON DELETE RESTRICT,
  meeting_date DATE NOT NULL,
  quarter TEXT NOT NULL,
  attendees JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  action_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  updated_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cqi_meetings_pharmacy_date
  ON public.cqi_meetings (pharmacy_id, meeting_date DESC);

CREATE TABLE IF NOT EXISTS public.cqi_meeting_incidents (
  meeting_id UUID NOT NULL REFERENCES public.cqi_meetings(id) ON DELETE CASCADE,
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  PRIMARY KEY (meeting_id, incident_id)
);

CREATE INDEX IF NOT EXISTS idx_cqi_meeting_incidents_incident
  ON public.cqi_meeting_incidents (incident_id);

-- ============================================================================
-- 8. Row-Level Security (RLS) — Enabled & Forced on all 8 tables
-- ============================================================================

ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents FORCE ROW LEVEL SECURITY;

ALTER TABLE public.incident_local_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_local_details FORCE ROW LEVEL SECURITY;

ALTER TABLE public.incident_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_revisions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.safety_self_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_self_assessments FORCE ROW LEVEL SECURITY;

ALTER TABLE public.cqi_action_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cqi_action_plans FORCE ROW LEVEL SECURITY;

ALTER TABLE public.cqi_action_plan_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cqi_action_plan_incidents FORCE ROW LEVEL SECURITY;

ALTER TABLE public.cqi_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cqi_meetings FORCE ROW LEVEL SECURITY;

ALTER TABLE public.cqi_meeting_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cqi_meeting_incidents FORCE ROW LEVEL SECURITY;

-- incidents policies
DROP POLICY IF EXISTS incidents_select_member ON public.incidents;
CREATE POLICY incidents_select_member ON public.incidents
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incidents.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS incidents_insert_member ON public.incidents;
CREATE POLICY incidents_insert_member ON public.incidents
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incidents.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS incidents_update_member ON public.incidents;
CREATE POLICY incidents_update_member ON public.incidents
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incidents.pharmacy_id
        AND m.is_active = true
    )
  )
  WITH CHECK (
    updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incidents.pharmacy_id
        AND m.is_active = true
    )
  );

-- incident_local_details policies
DROP POLICY IF EXISTS incident_local_select_member ON public.incident_local_details;
CREATE POLICY incident_local_select_member ON public.incident_local_details
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incident_local_details.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS incident_local_insert_member ON public.incident_local_details;
CREATE POLICY incident_local_insert_member ON public.incident_local_details
  FOR INSERT TO authenticated
  WITH CHECK (
    updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incident_local_details.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS incident_local_update_member ON public.incident_local_details;
CREATE POLICY incident_local_update_member ON public.incident_local_details
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incident_local_details.pharmacy_id
        AND m.is_active = true
    )
  )
  WITH CHECK (
    updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incident_local_details.pharmacy_id
        AND m.is_active = true
    )
  );

-- incident_revisions policies (append-only: SELECT + INSERT only)
DROP POLICY IF EXISTS incident_revisions_select_member ON public.incident_revisions;
CREATE POLICY incident_revisions_select_member ON public.incident_revisions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incident_revisions.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS incident_revisions_insert_member ON public.incident_revisions;
CREATE POLICY incident_revisions_insert_member ON public.incident_revisions
  FOR INSERT TO authenticated
  WITH CHECK (
    actor_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = incident_revisions.pharmacy_id
        AND m.is_active = true
    )
  );

-- safety_self_assessments policies
DROP POLICY IF EXISTS ssa_select_member ON public.safety_self_assessments;
CREATE POLICY ssa_select_member ON public.safety_self_assessments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = safety_self_assessments.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS ssa_insert_member ON public.safety_self_assessments;
CREATE POLICY ssa_insert_member ON public.safety_self_assessments
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = safety_self_assessments.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS ssa_update_member ON public.safety_self_assessments;
CREATE POLICY ssa_update_member ON public.safety_self_assessments
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = safety_self_assessments.pharmacy_id
        AND m.is_active = true
    )
  )
  WITH CHECK (
    updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = safety_self_assessments.pharmacy_id
        AND m.is_active = true
    )
  );

-- cqi_action_plans policies
DROP POLICY IF EXISTS cqi_plans_select_member ON public.cqi_action_plans;
CREATE POLICY cqi_plans_select_member ON public.cqi_action_plans
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = cqi_action_plans.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS cqi_plans_insert_member ON public.cqi_action_plans;
CREATE POLICY cqi_plans_insert_member ON public.cqi_action_plans
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = cqi_action_plans.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS cqi_plans_update_member ON public.cqi_action_plans;
CREATE POLICY cqi_plans_update_member ON public.cqi_action_plans
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = cqi_action_plans.pharmacy_id
        AND m.is_active = true
    )
  )
  WITH CHECK (
    updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = cqi_action_plans.pharmacy_id
        AND m.is_active = true
    )
  );

-- cqi_action_plan_incidents join policies
DROP POLICY IF EXISTS cqi_plan_incidents_select_member ON public.cqi_action_plan_incidents;
CREATE POLICY cqi_plan_incidents_select_member ON public.cqi_action_plan_incidents
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.cqi_action_plans p
      JOIN public.pharmacy_members m ON m.pharmacy_id = p.pharmacy_id
      WHERE p.id = cqi_action_plan_incidents.plan_id
        AND m.user_id = (SELECT auth.uid())
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS cqi_plan_incidents_insert_member ON public.cqi_action_plan_incidents;
CREATE POLICY cqi_plan_incidents_insert_member ON public.cqi_action_plan_incidents
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.cqi_action_plans p
      JOIN public.incidents i ON i.id = cqi_action_plan_incidents.incident_id
      JOIN public.pharmacy_members m ON m.pharmacy_id = p.pharmacy_id
      WHERE p.id = cqi_action_plan_incidents.plan_id
        AND i.pharmacy_id = p.pharmacy_id
        AND m.user_id = (SELECT auth.uid())
        AND m.is_active = true
    )
  );

-- cqi_meetings policies
DROP POLICY IF EXISTS cqi_meetings_select_member ON public.cqi_meetings;
CREATE POLICY cqi_meetings_select_member ON public.cqi_meetings
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = cqi_meetings.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS cqi_meetings_insert_member ON public.cqi_meetings;
CREATE POLICY cqi_meetings_insert_member ON public.cqi_meetings
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = cqi_meetings.pharmacy_id
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS cqi_meetings_update_member ON public.cqi_meetings;
CREATE POLICY cqi_meetings_update_member ON public.cqi_meetings
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = cqi_meetings.pharmacy_id
        AND m.is_active = true
    )
  )
  WITH CHECK (
    updated_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pharmacy_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.pharmacy_id = cqi_meetings.pharmacy_id
        AND m.is_active = true
    )
  );

-- cqi_meeting_incidents join policies
DROP POLICY IF EXISTS cqi_meeting_incidents_select_member ON public.cqi_meeting_incidents;
CREATE POLICY cqi_meeting_incidents_select_member ON public.cqi_meeting_incidents
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.cqi_meetings mt
      JOIN public.pharmacy_members m ON m.pharmacy_id = mt.pharmacy_id
      WHERE mt.id = cqi_meeting_incidents.meeting_id
        AND m.user_id = (SELECT auth.uid())
        AND m.is_active = true
    )
  );

DROP POLICY IF EXISTS cqi_meeting_incidents_insert_member ON public.cqi_meeting_incidents;
CREATE POLICY cqi_meeting_incidents_insert_member ON public.cqi_meeting_incidents
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.cqi_meetings mt
      JOIN public.incidents i ON i.id = cqi_meeting_incidents.incident_id
      JOIN public.pharmacy_members m ON m.pharmacy_id = mt.pharmacy_id
      WHERE mt.id = cqi_meeting_incidents.meeting_id
        AND i.pharmacy_id = mt.pharmacy_id
        AND m.user_id = (SELECT auth.uid())
        AND m.is_active = true
    )
  );

-- 9. Audit event types
ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'incident.created';
ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'incident.updated';
ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'cqi_plan.created';
ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'cqi_plan.updated';
ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'cqi_meeting.recorded';
ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'ssa.recorded';
ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'incident.export_requested';
