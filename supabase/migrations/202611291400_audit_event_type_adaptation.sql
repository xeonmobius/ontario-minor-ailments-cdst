-- Migration: audit_event_type_adaptation
-- Adds the prescription adaptation/renewal event to the audit.event_type ENUM.
-- Without it the app write of adaptation.performed is rejected by the
-- database; the app reports that failure on screen instead of hiding it.

ALTER TYPE audit.event_type ADD VALUE IF NOT EXISTS 'adaptation.performed';
