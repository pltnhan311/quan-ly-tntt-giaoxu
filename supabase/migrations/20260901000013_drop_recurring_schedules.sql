-- Recurring class schedules and per-session exceptions are no longer used.
-- Only parish_events (general events) remain. can_view_schedule() stays: parish_events uses it.
DROP TABLE IF EXISTS public.schedule_exceptions;
DROP TABLE IF EXISTS public.class_schedules;