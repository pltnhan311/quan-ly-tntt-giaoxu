-- Cleanup after removing the student check-in feature and the "GLV" note marker.
--
-- 1) attendance_sessions held the check-in codes students used to mark themselves present.
--    Nothing in the app uses it any more. Dropping the table also drops its policies.
-- 2) The attendance page used to write the text 'GLV' as the note of every record that had
--    no note, to tell teacher entries from student check-ins. Clear those markers.

BEGIN;

DROP TABLE IF EXISTS public.attendance_sessions;

UPDATE public.attendance_records
SET note = NULL
WHERE note = 'GLV';

COMMIT;
