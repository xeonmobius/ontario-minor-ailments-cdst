-- Migration: audit_event_type_medscheck
-- Adds the MedsCheck signing event to the audit.event_type ENUM.
-- Without it, the app's write of medscheck.forms_generated is rejected by the
-- database. The app reports that failure on screen instead of hiding it, but
-- the record is only made once this has been run.

ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'medscheck.forms_generated';
