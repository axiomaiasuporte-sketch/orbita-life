ALTER TABLE public.user_preferences ADD CONSTRAINT user_preferences_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.routine_blocks ADD CONSTRAINT routine_blocks_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.weekly_focus ADD CONSTRAINT weekly_focus_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.task_templates ADD CONSTRAINT task_templates_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.projects ADD CONSTRAINT projects_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.tasks ADD CONSTRAINT tasks_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.workout_plans ADD CONSTRAINT workout_plans_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.audit_events ADD CONSTRAINT audit_events_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
CREATE OR REPLACE FUNCTION public.consume_login_attempt(p_key_hash text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE attempts integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_key_hash, 0));
 DELETE FROM public.login_attempts WHERE key_hash = p_key_hash AND attempted_at < now() - interval '15 minutes';
 SELECT count(*) INTO attempts FROM public.login_attempts WHERE key_hash = p_key_hash;
 IF attempts >= 5 THEN RETURN false; END IF;
 INSERT INTO public.login_attempts(key_hash) VALUES(p_key_hash);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.consume_login_attempt(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_login_attempt(text) TO service_role;
CREATE INDEX tasks_project_idx ON public.tasks(project_id);
