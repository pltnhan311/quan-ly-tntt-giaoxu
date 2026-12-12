-- Parish-wide settings (one row). For now: the usual weekly session time shared by every class.
-- Every staff member reads it; only admin changes it.

BEGIN;

CREATE TABLE IF NOT EXISTS public.parish_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  session_weekday smallint NOT NULL DEFAULT 0 CHECK (session_weekday BETWEEN 0 AND 6),
  session_start time NOT NULL DEFAULT '09:00',
  session_end time NOT NULL DEFAULT '10:30',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT parish_settings_session_time_check CHECK (session_end > session_start)
);

INSERT INTO public.parish_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.parish_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can view parish settings" ON public.parish_settings;
CREATE POLICY "Staff can view parish settings" ON public.parish_settings
  FOR SELECT TO authenticated USING (public.can_view_schedule(auth.uid()));

DROP POLICY IF EXISTS "Admins can update parish settings" ON public.parish_settings;
CREATE POLICY "Admins can update parish settings" ON public.parish_settings
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP TRIGGER IF EXISTS update_parish_settings_updated_at ON public.parish_settings;
CREATE TRIGGER update_parish_settings_updated_at
  BEFORE UPDATE ON public.parish_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

COMMIT;