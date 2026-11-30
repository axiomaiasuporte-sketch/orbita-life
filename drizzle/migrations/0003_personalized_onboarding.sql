CREATE TABLE public.categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60), code text NOT NULL CHECK (char_length(code) BETWEEN 1 AND 30),
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id, code)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY categories_own ON public.categories FOR ALL TO authenticated USING(user_id = (select auth.uid())) WITH CHECK(user_id = (select auth.uid()));
CREATE TRIGGER categories_owner BEFORE INSERT ON public.categories FOR EACH ROW EXECUTE FUNCTION public.force_owner();
CREATE TRIGGER categories_lock BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.lock_owner();
CREATE TABLE public.goals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160), description text NOT NULL DEFAULT '' CHECK(char_length(description)<=5000),
 deadline date, category text NOT NULL DEFAULT 'pessoal', progress smallint NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
 milestones jsonb NOT NULL DEFAULT '[]', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goals TO authenticated;
GRANT ALL ON public.goals TO service_role;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY goals_own ON public.goals FOR ALL TO authenticated USING(user_id = (select auth.uid())) WITH CHECK(user_id = (select auth.uid()));
CREATE INDEX goals_user_date_idx ON public.goals(user_id, deadline);
CREATE TRIGGER goals_owner BEFORE INSERT ON public.goals FOR EACH ROW EXECUTE FUNCTION public.force_owner();
CREATE TRIGGER goals_lock BEFORE UPDATE ON public.goals FOR EACH ROW EXECUTE FUNCTION public.lock_owner();
CREATE TRIGGER goals_updated BEFORE UPDATE ON public.goals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
ALTER TABLE public.profiles ADD CONSTRAINT onboarding_step_range CHECK(onboarding_step BETWEEN 0 AND 5);
ALTER TABLE public.profiles ADD CONSTRAINT onboarding_data_object CHECK(jsonb_typeof(onboarding_data) = 'object' AND octet_length(onboarding_data::text) <= 50000);
CREATE OR REPLACE FUNCTION public.finish_onboarding(p_data jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE u uuid := auth.uid(); already_done boolean; block jsonb; n int := 0; modules jsonb; c record;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
 IF jsonb_typeof(p_data) <> 'object' OR octet_length(p_data::text) > 50000 THEN RAISE EXCEPTION 'INVALID_DATA'; END IF;
 SELECT onboarding_completed_at IS NOT NULL INTO already_done FROM public.profiles WHERE id = u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
 modules := COALESCE(p_data->'modules', '{"rotina":true,"semana":true,"anotacoes":true,"diario":true,"projetos":true,"estudos":true,"financeiro":true,"treinos":true,"casa":true,"revisao":true}'::jsonb);
 IF jsonb_typeof(modules) <> 'object' THEN RAISE EXCEPTION 'INVALID_MODULES'; END IF;
 UPDATE public.user_preferences SET
 space_name = COALESCE(NULLIF(p_data->>'spaceName',''), 'Meu espaço'),
 main_goal = p_data->>'goal', organize_style = p_data->>'style',
 day_start = COALESCE(NULLIF(p_data->>'dayStart',''),'06:00')::time,
 week_start = COALESCE((p_data->>'weekStart')::smallint,1),
 theme = COALESCE(p_data->>'theme','dark'), accent = COALESCE(p_data->>'accent','azul'),
 time_format = COALESCE(p_data->>'timeFormat','24h'), modules = modules,
 notifications = COALESCE(p_data->'notifications', '{"tarefas":true,"rotina":true,"financeiro":true,"revisao":true}'::jsonb)
 WHERE user_id = u;
 IF NOT already_done THEN
   IF jsonb_typeof(p_data->'blocks') <> 'array' OR jsonb_array_length(p_data->'blocks') > 50 THEN RAISE EXCEPTION 'INVALID_BLOCKS'; END IF;
   FOR block IN SELECT value FROM jsonb_array_elements(p_data->'blocks') LOOP
     n := n + 1;
     INSERT INTO public.routine_blocks(user_id,title,start_time,end_time,category,weekdays,sort_order)
     VALUES(u,block->>'title',(block->>'start')::time,NULLIF(block->>'end','')::time,
       COALESCE(block->>'category','pessoal'),COALESCE(ARRAY(SELECT jsonb_array_elements_text(block->'weekdays')::smallint),'{0,1,2,3,4,5,6}'),n);
   END LOOP;
   INSERT INTO public.task_templates(user_id,title,category,start_time) VALUES
   (u,'Definir a prioridade do dia','pessoal',COALESCE(NULLIF(p_data->>'wake',''),'07:00')::time),
   (u,'Preparar o próximo dia','pessoal',COALESCE(NULLIF(p_data->>'sleep',''),'23:00')::time - interval '30 minutes');
   INSERT INTO public.weekly_focus(user_id,weekday,title,category) VALUES
   (u,COALESCE((p_data->>'weekStart')::smallint,1),'Planejar prioridades da semana','pessoal'),
   (u,0,'Revisar a semana e celebrar conquistas','pessoal');
   INSERT INTO public.goals(user_id,title,category) VALUES (u,'Criar uma rotina que combine comigo','pessoal');
 END IF;
 FOR c IN SELECT * FROM (VALUES ('pessoal','Pessoal'),('trabalho','Trabalho'),('estudos','Estudos'),('projetos','Projetos'),('ideias','Ideias'),('financeiro','Financeiro'),('outros','Outros'),('casa','Casa'),('saude','Saúde'),('lazer','Lazer')) AS cats(code,name) LOOP
   INSERT INTO public.categories(user_id,code,name) VALUES(u,c.code,c.name) ON CONFLICT(user_id,code) DO NOTHING;
 END LOOP;
 UPDATE public.profiles SET display_name=COALESCE(NULLIF(p_data->>'name',''),display_name),
 onboarding_step=5, onboarding_data=p_data, onboarding_completed_at=COALESCE(onboarding_completed_at,now()) WHERE id=u;
END $$;
REVOKE ALL ON FUNCTION public.finish_onboarding(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.finish_onboarding(jsonb) TO authenticated;
