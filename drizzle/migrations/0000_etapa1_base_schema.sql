
-- ========== Helpers ==========
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

-- Forces user_id to the authenticated user on insert (never trusted from client).
CREATE OR REPLACE FUNCTION public.force_owner()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.user_id = auth.uid();
  END IF;
  IF NEW.user_id IS NULL THEN
    RAISE EXCEPTION 'user_id required';
  END IF;
  RETURN NEW;
END $$;

-- Prevents changing ownership on update.
CREATE OR REPLACE FUNCTION public.lock_owner()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.user_id = OLD.user_id;
  RETURN NEW;
END $$;

-- ========== Server-only tables ==========
CREATE TABLE public.reserved_usernames (
  username text PRIMARY KEY
);
GRANT ALL ON public.reserved_usernames TO service_role;
ALTER TABLE public.reserved_usernames ENABLE ROW LEVEL SECURITY;

INSERT INTO public.reserved_usernames (username) VALUES
 ('kaleby'),('admin'),('administrador'),('administrator'),('root'),('suporte'),('support'),
 ('sistema'),('system'),('moderador'),('moderator'),('staff'),('oficial'),('official'),
 ('orbita'),('api'),('www'),('ajuda'),('help'),('owner'),('dono'),('null'),('undefined'),
 ('superuser'),('equipe'),('team'),('contato'),('contact'),('seguranca'),('security');

CREATE TABLE public.owner_allowlist (
  email text PRIMARY KEY CHECK (email = lower(email)),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.owner_allowlist TO service_role;
ALTER TABLE public.owner_allowlist ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.login_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key_hash text NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_key_time_idx ON public.login_attempts (key_hash, attempted_at DESC);
GRANT ALL ON public.login_attempts TO service_role;
ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;

-- ========== Profiles ==========
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  display_name text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 60),
  avatar_url text,
  onboarding_step smallint NOT NULL DEFAULT 0,
  onboarding_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  onboarding_completed_at timestamptz,
  owner_template_applied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_format CHECK (username ~ '^[a-z0-9_.]{3,20}$')
);
CREATE UNIQUE INDEX profiles_username_key ON public.profiles (lower(username));

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (username, full_name, display_name, avatar_url, onboarding_step, onboarding_data, onboarding_completed_at)
  ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Username validation (format + reserved). "kaleby" only for allowlisted owner email.
CREATE OR REPLACE FUNCTION public.check_username_allowed(p_username text, p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_email text;
BEGIN
  IF p_username IS NULL OR p_username !~ '^[a-z0-9_.]{3,20}$' THEN
    RAISE EXCEPTION 'USERNAME_INVALID';
  END IF;
  IF EXISTS (SELECT 1 FROM public.reserved_usernames r WHERE r.username = lower(p_username)) THEN
    SELECT lower(u.email) INTO v_email FROM auth.users u WHERE u.id = p_user_id;
    IF NOT (lower(p_username) = 'kaleby' AND v_email IS NOT NULL
            AND EXISTS (SELECT 1 FROM public.owner_allowlist o WHERE o.email = v_email)) THEN
      RAISE EXCEPTION 'USERNAME_RESERVED';
    END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles p WHERE lower(p.username) = lower(p_username) AND p.id <> p_user_id) THEN
    RAISE EXCEPTION 'USERNAME_TAKEN';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.profiles_validate_username()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.username = lower(NEW.username);
  IF TG_OP = 'INSERT' OR NEW.username IS DISTINCT FROM OLD.username THEN
    PERFORM public.check_username_allowed(NEW.username, NEW.id);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER profiles_username_check BEFORE INSERT OR UPDATE OF username ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_validate_username();

-- Availability check used by the signup form (format/reserved/taken), no other data exposed.
CREATE OR REPLACE FUNCTION public.username_available(p_username text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_username IS NULL OR lower(p_username) !~ '^[a-z0-9_.]{3,20}$' THEN RETURN false; END IF;
  IF lower(p_username) = 'kaleby' THEN RETURN true; END IF; -- final check happens at signup against the allowlist
  IF EXISTS (SELECT 1 FROM public.reserved_usernames r WHERE r.username = lower(p_username)) THEN RETURN false; END IF;
  RETURN NOT EXISTS (SELECT 1 FROM public.profiles p WHERE lower(p.username) = lower(p_username));
END $$;
REVOKE ALL ON FUNCTION public.username_available(text) FROM public;
GRANT EXECUTE ON FUNCTION public.username_available(text) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.check_username_allowed(text, uuid) FROM public, anon, authenticated;

-- ========== Preferences ==========
CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY,
  space_name text NOT NULL DEFAULT 'Meu espaço' CHECK (char_length(space_name) <= 60),
  timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  day_start time NOT NULL DEFAULT '06:00',
  week_start smallint NOT NULL DEFAULT 1 CHECK (week_start BETWEEN 0 AND 6),
  theme text NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark','light','auto')),
  accent text NOT NULL DEFAULT 'azul' CHECK (char_length(accent) <= 20),
  time_format text NOT NULL DEFAULT '24h' CHECK (time_format IN ('24h','12h')),
  modules jsonb NOT NULL DEFAULT '{"rotina":true,"semana":true,"anotacoes":true,"diario":true,"projetos":true,"estudos":true,"financeiro":true,"treinos":true,"casa":true,"revisao":true}'::jsonb,
  notifications jsonb NOT NULL DEFAULT '{"tarefas":true,"rotina":true,"financeiro":true,"revisao":true}'::jsonb,
  dashboard_layout jsonb NOT NULL DEFAULT '[]'::jsonb,
  main_goal text,
  organize_style text,
  ai_enabled boolean NOT NULL DEFAULT true,
  ai_finance_allowed boolean NOT NULL DEFAULT false,
  gamification_enabled boolean NOT NULL DEFAULT true,
  sounds_enabled boolean NOT NULL DEFAULT false,
  haptics_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.user_preferences TO authenticated;
GRANT ALL ON public.user_preferences TO service_role;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prefs_select_own" ON public.user_preferences FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "prefs_insert_own" ON public.user_preferences FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "prefs_update_own" ON public.user_preferences FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER prefs_owner BEFORE INSERT ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION public.force_owner();
CREATE TRIGGER prefs_lock_owner BEFORE UPDATE ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION public.lock_owner();
CREATE TRIGGER prefs_updated_at BEFORE UPDATE ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========== Routine blocks ==========
CREATE TABLE public.routine_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  start_time time NOT NULL,
  end_time time,
  items text[] NOT NULL DEFAULT '{}',
  category text NOT NULL DEFAULT 'pessoal' CHECK (char_length(category) <= 30),
  weekdays smallint[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}',
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX routine_blocks_user_idx ON public.routine_blocks (user_id, start_time);

-- ========== Weekly focus ==========
CREATE TABLE public.weekly_focus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  at_time time,
  category text NOT NULL DEFAULT 'pessoal' CHECK (char_length(category) <= 30),
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX weekly_focus_user_idx ON public.weekly_focus (user_id, weekday);

-- ========== Recurring task templates ==========
CREATE TABLE public.task_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  description text CHECK (char_length(description) <= 2000),
  category text NOT NULL DEFAULT 'pessoal' CHECK (char_length(category) <= 30),
  priority text NOT NULL DEFAULT 'media' CHECK (priority IN ('baixa','media','alta')),
  start_time time,
  weekdays smallint[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}',
  active boolean NOT NULL DEFAULT true,
  starts_on date NOT NULL DEFAULT current_date,
  ends_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX task_templates_user_idx ON public.task_templates (user_id);

-- ========== Projects ==========
CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  objective text CHECK (char_length(objective) <= 500),
  description text CHECK (char_length(description) <= 5000),
  deadline date,
  priority text NOT NULL DEFAULT 'media' CHECK (priority IN ('baixa','media','alta')),
  status text NOT NULL DEFAULT 'em_andamento' CHECK (status IN ('planejado','em_andamento','pausado','concluido')),
  progress smallint NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  notes text CHECK (char_length(notes) <= 20000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX projects_user_idx ON public.projects (user_id);

-- ========== Tasks (one-off + daily occurrences of templates) ==========
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  template_id uuid REFERENCES public.task_templates(id) ON DELETE SET NULL,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  description text CHECK (char_length(description) <= 2000),
  category text NOT NULL DEFAULT 'pessoal' CHECK (char_length(category) <= 30),
  priority text NOT NULL DEFAULT 'media' CHECK (priority IN ('baixa','media','alta')),
  due_date date,
  start_time time,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','concluida','pulada')),
  completed_at timestamptz,
  version int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX tasks_user_date_idx ON public.tasks (user_id, due_date);
CREATE UNIQUE INDEX tasks_template_date_key ON public.tasks (template_id, due_date) WHERE template_id IS NOT NULL;

-- ========== Workout plans ==========
CREATE TABLE public.workout_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  kind text NOT NULL DEFAULT 'forca' CHECK (kind IN ('forca','cardio','mobilidade','descanso')),
  at_time time,
  exercises jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX workout_plans_user_idx ON public.workout_plans (user_id, weekday);

-- ========== Audit log ==========
CREATE TABLE public.audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('login','logout','logout_all','password_change','profile_update','export','import','account_delete','invite')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_user_idx ON public.audit_events (user_id, created_at DESC);
GRANT SELECT, INSERT ON public.audit_events TO authenticated;
GRANT ALL ON public.audit_events TO service_role;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_select_own" ON public.audit_events FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "audit_insert_own" ON public.audit_events FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE TRIGGER audit_owner BEFORE INSERT ON public.audit_events FOR EACH ROW EXECUTE FUNCTION public.force_owner();

-- ========== Grants, RLS and triggers for owned tables ==========
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['routine_blocks','weekly_focus','task_templates','projects','tasks','workout_plans'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (user_id = auth.uid())', t || '_select_own', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid())', t || '_insert_own', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())', t || '_update_own', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (user_id = auth.uid())', t || '_delete_own', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION public.force_owner()', t || '_owner', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.lock_owner()', t || '_lock_owner', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t || '_updated_at', t);
  END LOOP;
END $$;

-- Linked project/template must belong to the same user.
CREATE OR REPLACE FUNCTION public.tasks_check_links()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.project_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.projects p WHERE p.id = NEW.project_id AND p.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'INVALID_PROJECT';
  END IF;
  IF NEW.template_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.task_templates tt WHERE tt.id = NEW.template_id AND tt.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'INVALID_TEMPLATE';
  END IF;
  IF NEW.status = 'concluida' AND NEW.completed_at IS NULL THEN NEW.completed_at = now(); END IF;
  IF NEW.status <> 'concluida' THEN NEW.completed_at = NULL; END IF;
  IF TG_OP = 'UPDATE' THEN NEW.version = OLD.version + 1; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER tasks_links BEFORE INSERT OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.tasks_check_links();

-- ========== Owner template (applied once, server-side) ==========
CREATE OR REPLACE FUNCTION public.apply_owner_template(p_user uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_applied timestamptz;
BEGIN
  SELECT owner_template_applied_at INTO v_applied FROM public.profiles WHERE id = p_user FOR UPDATE;
  IF NOT FOUND OR v_applied IS NOT NULL THEN RETURN; END IF;

  -- Rotina diária (seção 4)
  INSERT INTO public.routine_blocks (user_id, title, start_time, end_time, items, category, sort_order) VALUES
  (p_user,'Acordar','08:00','08:10',ARRAY['Levantar','Arrumar a cama','Abrir as janelas','Organizar rapidamente o ambiente'],'pessoal',1),
  (p_user,'Higiene e skincare','08:10','08:25',ARRAY['Escovar os dentes','Lavar o rosto','Fazer skincare da manhã','Cuidados pessoais'],'pessoal',2),
  (p_user,'Café da manhã','08:25','08:45',ARRAY['Tomar café','Organizar o que foi utilizado'],'refeicao',3),
  (p_user,'Organização da casa','08:45','09:15',ARRAY['Lavar a louça acumulada','Limpar a pia e a bancada','Guardar objetos fora do lugar','Organizar quarto e mesa','Verificar o lixo'],'casa',4),
  (p_user,'AXIOMA IA','09:15','11:15',ARRAY['Desenvolver agentes de inteligência artificial','Configurar automações','Criar soluções para atendimento pelo WhatsApp','Melhorar serviços','Testar funcionalidades','Desenvolver projetos','Organizar processos'],'trabalho',5),
  (p_user,'Aprendizado digital','11:15','12:15',ARRAY['Inteligência artificial','Programação','Desenvolvimento web','Automação','Marketing digital','Vendas','Ferramentas tecnológicas'],'estudos',6),
  (p_user,'Pausa e organização','12:15','12:30','{}','descanso',7),
  (p_user,'Almoço','12:30','13:15',ARRAY['Almoçar','Organizar o ambiente'],'refeicao',8),
  (p_user,'Descanso','13:15','14:00','{}','descanso',9),
  (p_user,'Segundo bloco AXIOMA IA','14:00','16:00',ARRAY['Criação de conteúdo','Divulgação','Marketing','Prospecção','Organização de projetos','Desenvolvimento de soluções','Organização comercial'],'trabalho',10),
  (p_user,'Pausa e lanche','16:00','16:30','{}','refeicao',11),
  (p_user,'Horário flexível','16:30','17:30',ARRAY['Finalizar tarefas pendentes','Organizar projetos','Estudar','Treino de força nos dias programados','Resolver atividades pessoais'],'pessoal',12),
  (p_user,'Preparação para atividade física','17:30','17:45','{}','saude',13),
  (p_user,'Aquecimento','17:45','18:00','{}','saude',14),
  (p_user,'Atividade física','18:00','19:00','{}','saude',15),
  (p_user,'Banho e recuperação','19:00','19:30','{}','pessoal',16),
  (p_user,'Jantar','19:30','20:00','{}','refeicao',17),
  (p_user,'Tempo livre','20:00','22:00',ARRAY['Conversar com minha namorada','Fazer chamadas','Jogar','Conversar com amigos','Assistir conteúdos','Entretenimento','Relaxar'],'lazer',18),
  (p_user,'Organização leve','22:00','22:15','{}','casa',19),
  (p_user,'Skincare noturno e higiene','22:15','22:30','{}','pessoal',20),
  (p_user,'Desacelerar e preparar o próximo dia','22:30','23:00','{}','descanso',21),
  (p_user,'Dormir','23:00',NULL,'{}','descanso',22);

  -- Planejamento semanal (seção 5). 0=domingo .. 6=sábado
  INSERT INTO public.weekly_focus (user_id, weekday, title, at_time, category, sort_order) VALUES
  (p_user,1,'Planejamento da semana',NULL,'trabalho',1),(p_user,1,'Organização de projetos',NULL,'trabalho',2),(p_user,1,'Definição de prioridades',NULL,'trabalho',3),(p_user,1,'Treino de força A','18:00','saude',4),(p_user,1,'Varrer ou aspirar',NULL,'casa',5),(p_user,1,'Passar pano',NULL,'casa',6),
  (p_user,2,'Desenvolvimento de agentes de IA',NULL,'trabalho',1),(p_user,2,'Configuração de automações',NULL,'trabalho',2),(p_user,2,'Testes de funcionalidades',NULL,'trabalho',3),(p_user,2,'Corrida ou caminhada','18:00','saude',4),(p_user,2,'Limpeza do banheiro',NULL,'casa',5),(p_user,2,'Organização de roupas',NULL,'casa',6),
  (p_user,3,'Conteúdo e identidade visual',NULL,'trabalho',1),(p_user,3,'Planejamento do Instagram',NULL,'trabalho',2),(p_user,3,'Criação de publicações',NULL,'trabalho',3),(p_user,3,'Treino de força B','18:00','saude',4),(p_user,3,'Tirar pó',NULL,'casa',5),(p_user,3,'Organizar cozinha',NULL,'casa',6),
  (p_user,4,'Marketing e vendas',NULL,'trabalho',1),(p_user,4,'Prospecção',NULL,'trabalho',2),(p_user,4,'Estratégias comerciais',NULL,'trabalho',3),(p_user,4,'Corrida ou caminhada','18:00','saude',4),(p_user,4,'Varrer ou aspirar',NULL,'casa',5),(p_user,4,'Passar pano',NULL,'casa',6),
  (p_user,5,'Testes e melhorias',NULL,'trabalho',1),(p_user,5,'Revisão dos projetos',NULL,'trabalho',2),(p_user,5,'Organização das entregas',NULL,'trabalho',3),(p_user,5,'Treino de força C','18:00','saude',4),(p_user,5,'Limpeza do banheiro',NULL,'casa',5),(p_user,5,'Organização de roupas',NULL,'casa',6),
  (p_user,6,'Aprendizado',NULL,'estudos',1),(p_user,6,'Novas tecnologias',NULL,'estudos',2),(p_user,6,'Experimentação',NULL,'estudos',3),(p_user,6,'Projetos pessoais',NULL,'trabalho',4),(p_user,6,'Corrida ou caminhada','18:00','saude',5),(p_user,6,'Organização da cozinha',NULL,'casa',6),
  (p_user,0,'Descanso',NULL,'descanso',1),(p_user,0,'Revisão semanal',NULL,'pessoal',2),(p_user,0,'Organização leve',NULL,'casa',3),(p_user,0,'Preparação da próxima semana',NULL,'pessoal',4),(p_user,0,'Mobilidade opcional',NULL,'saude',5);

  -- Projeto (seção 10)
  INSERT INTO public.projects (user_id, name, objective, status, priority) VALUES
  (p_user,'AXIOMA IA','Desenvolver agentes de IA, automações e soluções de atendimento pelo WhatsApp.','em_andamento','alta');

  -- Treinos (seção 11)
  INSERT INTO public.workout_plans (user_id, weekday, title, kind, at_time, exercises, sort_order) VALUES
  (p_user,1,'Força A','forca','18:00','[{"name":"Flexões"},{"name":"Chest press com elástico"},{"name":"Tríceps com elástico"},{"name":"Flexão inclinada","optional":true}]',1),
  (p_user,2,'Corrida leve ou caminhada','cardio','18:00','[]',2),
  (p_user,3,'Força B','forca','18:00','[{"name":"Remada com elástico"},{"name":"Rosca bíceps"},{"name":"Desenvolvimento de ombros"},{"name":"Pull-apart"}]',3),
  (p_user,4,'Corrida leve ou caminhada','cardio','18:00','[]',4),
  (p_user,5,'Força C','forca','18:00','[{"name":"Agachamento"},{"name":"Ponte de glúteos"},{"name":"Afundo ou sentar e levantar"},{"name":"Bird dog"}]',5),
  (p_user,6,'Corrida leve ou caminhada','cardio','18:00','[]',6),
  (p_user,0,'Descanso ou mobilidade leve','mobilidade',NULL,'[]',7);

  -- Organização da casa (seção 11) como tarefas recorrentes
  INSERT INTO public.task_templates (user_id, title, category, weekdays) VALUES
  (p_user,'Arrumar cama','casa','{0,1,2,3,4,5,6}'),
  (p_user,'Lavar louça','casa','{0,1,2,3,4,5,6}'),
  (p_user,'Limpar bancada','casa','{0,1,2,3,4,5,6}'),
  (p_user,'Organizar quarto e mesa','casa','{0,1,2,3,4,5,6}'),
  (p_user,'Guardar objetos','casa','{0,1,2,3,4,5,6}'),
  (p_user,'Verificar lixo','casa','{0,1,2,3,4,5,6}'),
  (p_user,'Varrer ou aspirar','casa','{1,4}'),
  (p_user,'Passar pano','casa','{1,4}'),
  (p_user,'Limpar banheiro','casa','{2,5}'),
  (p_user,'Organizar roupas','casa','{2,5}'),
  (p_user,'Lavanderia','casa','{2,5}'),
  (p_user,'Tirar pó','casa','{3,6}'),
  (p_user,'Organizar cozinha','casa','{3,6}'),
  (p_user,'Verificar geladeira','casa','{3,6}'),
  (p_user,'Trocar toalhas ou roupa de cama quando necessário','casa','{3,6}'),
  (p_user,'Organização leve','casa','{0}');

  UPDATE public.profiles
     SET owner_template_applied_at = now(),
         onboarding_completed_at = COALESCE(onboarding_completed_at, now())
   WHERE id = p_user;
END $$;
REVOKE ALL ON FUNCTION public.apply_owner_template(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.maybe_apply_owner_template(p_user uuid, p_email text, p_confirmed timestamptz)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_confirmed IS NULL OR p_email IS NULL THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.owner_allowlist o WHERE o.email = lower(p_email)) THEN
    PERFORM public.apply_owner_template(p_user);
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.maybe_apply_owner_template(uuid, text, timestamptz) FROM public, anon, authenticated;

-- ========== Signup / confirmation triggers on auth.users ==========
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_username text := lower(NULLIF(trim(NEW.raw_user_meta_data->>'username'), ''));
  v_full text := left(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), 120);
BEGIN
  IF v_username IS NULL THEN
    v_username := 'user_' || substr(replace(NEW.id::text, '-', ''), 1, 10);
  END IF;
  INSERT INTO public.profiles (id, username, full_name, display_name)
  VALUES (NEW.id, v_username, v_full, left(split_part(v_full, ' ', 1), 60));
  INSERT INTO public.user_preferences (user_id) VALUES (NEW.id);
  PERFORM public.maybe_apply_owner_template(NEW.id, NEW.email, NEW.email_confirmed_at);
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_user_confirmed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL THEN
    PERFORM public.maybe_apply_owner_template(NEW.id, NEW.email, NEW.email_confirmed_at);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_confirmed AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_confirmed();

-- When the owner email is added later, apply to an already-confirmed account.
CREATE OR REPLACE FUNCTION public.handle_allowlist_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  FOR r IN SELECT u.id, u.email, u.email_confirmed_at FROM auth.users u WHERE lower(u.email) = NEW.email LOOP
    PERFORM public.maybe_apply_owner_template(r.id, r.email, r.email_confirmed_at);
  END LOOP;
  RETURN NEW;
END $$;
CREATE TRIGGER on_owner_allowlist_insert AFTER INSERT ON public.owner_allowlist
  FOR EACH ROW EXECUTE FUNCTION public.handle_allowlist_insert();

REVOKE ALL ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_user_confirmed() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_allowlist_insert() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.profiles_validate_username() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.tasks_check_links() FROM public, anon, authenticated;
