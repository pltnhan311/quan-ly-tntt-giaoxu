-- Keep the original file name of an uploaded material so downloads use the same name.
-- The stored object keeps a safe generated key; this column holds the name the user chose.

ALTER TABLE public.learning_materials
  ADD COLUMN IF NOT EXISTS file_name text;

ALTER TABLE public.learning_materials
  DROP CONSTRAINT IF EXISTS learning_materials_file_name_length;
ALTER TABLE public.learning_materials
  ADD CONSTRAINT learning_materials_file_name_length
  CHECK (file_name IS NULL OR char_length(file_name) <= 255);
