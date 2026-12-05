-- Lean OCP CQI Meeting Agenda fields (note taker, prior follow-ups,
-- successes/safety tips, team-sharing confirmation).
ALTER TABLE public.cqi_meetings
  ADD COLUMN IF NOT EXISTS agenda_sections JSONB NOT NULL DEFAULT '{}'::jsonb;
