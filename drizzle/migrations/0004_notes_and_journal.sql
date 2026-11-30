CREATE TABLE public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'nota' CHECK (type IN ('nota','diario')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  content text NOT NULL DEFAULT '' CHECK (char_length(content) <= 20000),
  category text NOT NULL DEFAULT 'pessoal' CHECK (char_length(category) BETWEEN 1 AND 40),
  is_favorite boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX notes_user_updated_idx ON public.notes(user_id, updated_at DESC) WHERE deleted_at IS NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notes TO authenticated;
GRANT ALL ON public.notes TO service_role;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY notes_own ON public.notes FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));
CREATE TRIGGER notes_owner BEFORE INSERT ON public.notes FOR EACH ROW EXECUTE FUNCTION public.force_owner();
CREATE TRIGGER notes_lock BEFORE UPDATE ON public.notes FOR EACH ROW EXECUTE FUNCTION public.lock_owner();
CREATE TRIGGER notes_updated BEFORE UPDATE ON public.notes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
