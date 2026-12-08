import { t } from "@/i18n/pt-BR";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Clock3, Dumbbell, Pause, Pencil, Play, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { EmptyState } from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createWorkoutPlan, deleteWorkoutPlan, fetchWorkoutPlans, updateWorkoutPlan, type WorkoutExercise, type WorkoutPlanInput } from "@/services/routine";
import { fetchExerciseCatalog, searchExerciseCatalog, findCatalogExercise as resolveCatalogExercise, translateExerciseName, translateExerciseText, type ExerciseCatalogItem } from "@/data/exercise-library";
import { ExerciseCatalogDemo } from "@/components/app/ExerciseCatalogDemo";

export const Route = createFileRoute("/_authenticated/treinos")({
  head: () => ({ meta: [{ title: t.pageMetadata.workouts.title }, { name: "description", content: t.pageMetadata.workouts.description }, { property: "og:title", content: t.pageMetadata.workouts.title }, { property: "og:description", content: t.pageMetadata.workouts.description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: WorkoutsPage,
});

const DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const KINDS = [["forca", "Força"], ["cardio", "Cardio"], ["mobilidade", "Mobilidade"], ["descanso", "Descanso"]] as const;
const control = "h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
type Draft = WorkoutPlanInput;
const emptyDraft = (): Draft => ({ title: "", weekday: 1, kind: "forca", at_time: "18:00", exercises: [] });
const emptyExercise = (): WorkoutExercise => ({ name: "", sets: 3, reps: 10, durationSeconds: 30, restSeconds: 60, instructions: "", mediaUrl: "" });

function WorkoutsPage() {
  const qc = useQueryClient();
  const { data: plans = [], isLoading, isError } = useQuery({ queryKey: ["workout-plans"], queryFn: fetchWorkoutPlans });
  const { data: exerciseCatalog = [], isLoading: catalogLoading, isError: catalogError } = useQuery({ queryKey: ["exercise-catalog"], queryFn: fetchExerciseCatalog, staleTime: 24 * 60 * 60 * 1000, retry: 1 });
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [exercise, setExercise] = useState<WorkoutExercise>(emptyExercise);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingExercise, setEditingExercise] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [catalogVisibleCount, setCatalogVisibleCount] = useState(30);
  const catalogResults = useMemo(() => searchExerciseCatalog(exerciseCatalog, exercise.name), [exerciseCatalog, exercise.name]);
  const visibleCatalogExercises = catalogResults.slice(0, catalogVisibleCount);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(30);
  const [running, setRunning] = useState(false);
  const [timerLabel, setTimerLabel] = useState("Exercício");
  const [timerEndAt, setTimerEndAt] = useState<number | null>(null);
  useEffect(() => {
    if (!running || timerEndAt === null) return;
    const update = () => {
      const remaining = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) { setRunning(false); setTimerEndAt(null); }
    };
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [running, timerEndAt]);

  const sortedPlans = useMemo(() => [...plans].sort((a, b) => a.weekday - b.weekday || a.sort_order - b.sort_order), [plans]);

  function resetForm() { setEditingId(null); setDraft(emptyDraft()); setExercise(emptyExercise()); setEditingExercise(null); }
  function editPlan(plan: (typeof plans)[number]) {
    setEditingId(plan.id);
    setDraft({ title: plan.title, weekday: plan.weekday, kind: plan.kind, at_time: plan.at_time?.slice(0, 5) ?? "", exercises: (Array.isArray(plan.exercises) ? plan.exercises : []) as unknown as WorkoutExercise[] });
    setExercise(emptyExercise()); setEditingExercise(null);
  }
  function chooseCatalogExercise(item: ExerciseCatalogItem) {
    setExercise((current) => ({ ...current, name: item.name, catalogId: item.id, instructions: item.instructions.join("\n"), imageStart: item.imageStart ?? "", imagePeak: item.imagePeak ?? "", imageMain: item.imageMain ?? "", description: item.description, tips: item.tips, equipment: item.equipment, bodyPart: item.bodyPart, primaryMuscles: item.primaryMuscles, secondaryMuscles: item.secondaryMuscles, mediaUrl: "" }));
  }
  function findCatalogExercise(name: string) {
    return resolveCatalogExercise(exerciseCatalog, name);
  }
  function saveExercise(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!exercise.name.trim()) { toast.error("Informe o nome do exercício."); return; }
    const next = [...draft.exercises];
    if (editingExercise === null) next.push({ ...exercise, name: exercise.name.trim() });
    else next[editingExercise] = { ...exercise, name: exercise.name.trim() };
    setDraft((current) => ({ ...current, exercises: next }));
    setExercise(emptyExercise()); setEditingExercise(null);
  }
  function editExercise(index: number) { setExercise({ ...emptyExercise(), ...draft.exercises[index] }); setEditingExercise(index); }
  function removeExercise(index: number) { setDraft((current) => ({ ...current, exercises: current.exercises.filter((_, i) => i !== index) })); if (editingExercise === index) { setExercise(emptyExercise()); setEditingExercise(null); } }

  async function savePlan() {
    if (!draft.title.trim()) { toast.error("Dê um nome para o treino."); return; }
    setSaving(true);
    try {
      const payload = { ...draft, title: draft.title.trim(), at_time: draft.at_time || null };
      if (editingId) await updateWorkoutPlan(editingId, payload);
      else await createWorkoutPlan(payload, plans.length + 1);
      await qc.invalidateQueries({ queryKey: ["workout-plans"] });
      await qc.invalidateQueries({ queryKey: ["day-overview"] });
      toast.success(editingId ? "Treino atualizado." : "Treino criado.");
      resetForm();
    } catch { toast.error("Não foi possível salvar o treino."); }
    finally { setSaving(false); }
  }
  async function removePlan(id: string) {
    if (!window.confirm("Excluir este treino?")) return;
    try {
      await deleteWorkoutPlan(id);
      await qc.invalidateQueries({ queryKey: ["workout-plans"] });
      await qc.invalidateQueries({ queryKey: ["day-overview"] });
      if (selectedPlanId === id) setSelectedPlanId(null);
      if (editingId === id) resetForm();
      toast.success("Treino excluído.");
    } catch { toast.error("Não foi possível excluir o treino."); }
  }
  function startTimer(duration: number, label: string) { const safeDuration = Math.max(1, duration); setSeconds(safeDuration); setTimerLabel(label); setTimerEndAt(Date.now() + safeDuration * 1000); setRunning(true); }
  function toggleTimer() {
    if (running) { setRunning(false); setTimerEndAt(null); return; }
    const remaining = seconds <= 0 ? 30 : seconds;
    if (seconds <= 0) { setSeconds(remaining); setTimerLabel("Exercício"); }
    setTimerEndAt(Date.now() + remaining * 1000); setRunning(true);
  }
  const formatTime = (value: number) => String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");

  return <AppShell>
    <div className="mx-auto max-w-6xl animate-rise">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="flex items-center gap-2 text-sm font-medium text-primary-glow"><Activity className="size-4" /> Saúde e movimento</p><h1 className="mt-2 text-3xl font-bold sm:text-4xl">Meus treinos</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Organize sua semana, acompanhe cada exercício e use o temporizador durante a atividade. Respeite seu ritmo e faça pausas quando precisar.</p></div>
        <Button onClick={resetForm}><Plus className="mr-2 size-4" /> Novo treino</Button>
      </div>

      <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="surface-card p-5 sm:p-6">
          <div className="flex items-center justify-between"><div><h2 className="font-semibold">Programação semanal</h2><p className="mt-1 text-xs text-muted-foreground">{plans.length} {plans.length === 1 ? "treino cadastrado" : "treinos cadastrados"}</p></div><Dumbbell className="size-5 text-primary-glow" /></div>
          {isLoading ? <p className="py-10 text-center text-sm text-muted-foreground">Carregando treinos...</p> : null}
          {isError ? <p className="py-10 text-center text-sm text-destructive">Não foi possível carregar. Atualize a página.</p> : null}
          {!isLoading && !isError && plans.length === 0 ? <EmptyState className="mt-5" icon={<Dumbbell />} title="Sua semana está sem treinos" text="Crie um plano para organizar exercícios, horários e pausas." /> : null}
          <div className="mt-5 space-y-3">
            {sortedPlans.map((plan) => {
              const list = (Array.isArray(plan.exercises) ? plan.exercises : []) as unknown as WorkoutExercise[];
              return <article key={plan.id} className={"rounded-xl border p-4 transition " + (selectedPlanId === plan.id ? "border-primary/60 bg-primary-soft/30" : "border-border bg-background/40")}>
                <div className="flex items-start gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-glow"><Dumbbell className="size-5" /></div>
                  <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{plan.title}</h3><span className="rounded-full bg-muted px-2 py-1 text-[11px] text-muted-foreground">{KINDS.find(([k]) => k === plan.kind)?.[1] ?? plan.kind}</span></div><p className="mt-1 text-xs text-muted-foreground">{DAYS[plan.weekday]}{plan.at_time ? " · " + plan.at_time.slice(0,5) : ""} · {list.length} exercício(s)</p>
                    <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setSelectedPlanId(selectedPlanId === plan.id ? null : plan.id)}>{selectedPlanId === plan.id ? "Fechar treino" : "Abrir treino"}</Button><Button size="icon" variant="ghost" aria-label="Editar treino" onClick={() => editPlan(plan)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label="Excluir treino" onClick={() => removePlan(plan.id)}><Trash2 className="size-4 text-destructive" /></Button></div>
                    {selectedPlanId === plan.id ? <div className="mt-4 space-y-3 border-t border-border pt-4">{plan.kind === "cardio" ? <CardioTracker activityName={plan.title} /> : null}{list.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum exercício cadastrado.</p> : list.map((ex, index) => <div key={index} className="rounded-lg border border-border bg-background/70 p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-medium">{index + 1}. {translateExerciseName(ex.name, ex.catalogId)} {ex.optional ? <span className="text-xs text-muted-foreground">(opcional)</span> : null}</p><p className="mt-1 text-xs text-muted-foreground">{ex.sets ?? 3} séries · {ex.reps ? ex.reps + " repetições" : (ex.durationSeconds ?? 30) + " s"} · pausa {ex.restSeconds ?? 60} s</p></div>{ex.durationSeconds ? <Button size="sm" variant="outline" onClick={() => startTimer(ex.durationSeconds ?? 30, ex.name)}> <Play className="mr-1 size-3" /> Iniciar</Button> : null}</div>
                      {ex.description ? <p className="mt-2 text-xs text-muted-foreground">{translateExerciseText(ex.description)}</p> : null}
                      {/(corrida|caminhada|correr|caminhar|running|walking)/i.test(ex.name) ? <CardioTracker activityName={ex.name} /> : null}
                      {ex.instructions ? <div className="mt-2"><p className="text-[11px] font-semibold text-foreground">Como fazer</p><p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">{translateExerciseText(ex.instructions)}</p></div> : null}
                      {(ex.equipment || ex.bodyPart || ex.primaryMuscles?.length) ? <div className="mt-2 flex flex-wrap gap-1.5">{ex.equipment ? <span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">Equipamento: {translateExerciseText(ex.equipment)}</span> : null}{ex.bodyPart ? <span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">Região: {translateExerciseText(ex.bodyPart.replace(/_/g, " "))}</span> : null}{ex.primaryMuscles?.map((muscle) => <span key={muscle} className="rounded-full bg-primary-soft px-2 py-1 text-[10px] text-primary">{translateExerciseText(muscle.replace(/_/g, " "))}</span>)}</div> : null}
                      {ex.tips?.length ? <div className="mt-2 rounded-lg bg-muted/50 p-2"><p className="text-[11px] font-semibold">Dicas de execução</p><ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-muted-foreground">{ex.tips.map((tip, tipIndex) => <li key={tipIndex}>{translateExerciseText(tip)}</li>)}</ul></div> : null}
                      {(ex.imageStart || ex.imagePeak || ex.imageMain) ? <ExerciseCatalogDemo exercise={ex} /> : findCatalogExercise(ex.name) ? <ExerciseCatalogDemo exercise={findCatalogExercise(ex.name)!} /> : <p className="mt-3 text-xs text-muted-foreground">Demonstração ainda não disponível para este exercício.</p>}
                      <Button type="button" size="sm" variant="ghost" className="mt-2" onClick={() => startTimer(ex.restSeconds ?? 60, "Pausa")}> <Clock3 className="mr-1 size-3" /> Iniciar pausa</Button>
                    </div>)}</div> : null}
                  </div>
                </div>
              </article>;
            })}
          </div>
        </section>

        <div className="space-y-6">
          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center gap-2"><Clock3 className="size-5 text-primary-glow" /><h2 className="font-semibold">Temporizador</h2></div>
            <div className="mt-5 rounded-2xl border border-border bg-background/60 p-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{timerLabel}</p><p className="mt-2 font-display text-5xl font-bold tabular-nums">{formatTime(seconds)}</p>
              <div className="mt-5 flex justify-center gap-2"><Button type="button" onClick={toggleTimer}>{running ? <><Pause className="mr-2 size-4" /> Pausar</> : <><Play className="mr-2 size-4" /> {seconds === 0 ? "Iniciar novamente" : "Iniciar / continuar"}</>}</Button><Button type="button" variant="outline" onClick={() => { setRunning(false); setTimerEndAt(null); setSeconds(30); setTimerLabel("Exercício"); }}><RotateCcw className="mr-2 size-4" /> Reiniciar</Button></div>
              {seconds === 0 ? <p className="mt-3 text-sm font-medium text-primary-glow">Tempo concluído. Faça uma pausa se precisar.</p> : null}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2"><Button size="sm" variant="outline" onClick={() => startTimer(30, "Exercício · 30 s")}>30 segundos</Button><Button size="sm" variant="outline" onClick={() => startTimer(60, "Pausa · 1 min")}>Pausa · 1 min</Button></div>
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2"><div><h2 className="font-semibold">{editingId ? "Editar treino" : "Criar treino"}</h2><p className="mt-1 text-xs text-muted-foreground">Monte sua sequência de exercícios.</p></div>{editingId ? <Button size="icon" variant="ghost" onClick={resetForm} aria-label="Cancelar edição"><X className="size-4" /></Button> : null}</div>
            <div className="mt-4 space-y-3">
              <label className="block space-y-1.5 text-sm"><span className="font-medium">Nome</span><Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Ex.: Treino de segunda" maxLength={120} required /></label>
              <div className="grid grid-cols-2 gap-2"><label className="space-y-1.5 text-sm"><span className="font-medium">Dia</span><select className={control} value={draft.weekday} onChange={(e) => setDraft({ ...draft, weekday: Number(e.target.value) })}>{DAYS.map((day, i) => <option key={day} value={i}>{day}</option>)}</select></label><label className="space-y-1.5 text-sm"><span className="font-medium">Tipo</span><select className={control} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>{KINDS.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
              <label className="block space-y-1.5 text-sm"><span className="font-medium">Horário (opcional)</span><Input type="time" value={draft.at_time ?? ""} onChange={(e) => setDraft({ ...draft, at_time: e.target.value })} /></label>
              <div className="border-t border-border pt-3"><p className="text-sm font-semibold">Exercícios ({draft.exercises.length})</p>
                {draft.exercises.map((ex, i) => <div key={i} className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-border p-2 text-sm"><span className="min-w-0 truncate">{translateExerciseName(ex.name, ex.catalogId)}</span><span className="flex shrink-0 gap-1"><Button type="button" size="icon" variant="ghost" onClick={() => editExercise(i)}><Pencil className="size-3.5" /></Button><Button type="button" size="icon" variant="ghost" onClick={() => removeExercise(i)}><X className="size-3.5" /></Button></span></div>)}
              </div>
              <div className="rounded-xl border border-border bg-background/40 p-3"><p className="mb-2 text-xs text-muted-foreground">Biblioteca de exercícios · {catalogLoading ? "carregando catálogo..." : `${exerciseCatalog.length} exercícios disponíveis`} · imagens de referência</p><p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Plus className="size-4" /> {editingExercise === null ? "Adicionar exercício" : "Editar exercício"}</p>
                <form className="space-y-3" onSubmit={saveExercise}>
                  <label className="block space-y-1 text-xs"><span>Nome do exercício</span><Input value={exercise.name} onChange={(e) => { setCatalogVisibleCount(30); setExercise({ ...exercise, name: e.target.value, catalogId: "", instructions: "", imageStart: "", imagePeak: "", imageMain: "", description: "", tips: [], equipment: "", bodyPart: "", primaryMuscles: [], secondaryMuscles: [] }); }} placeholder="Pesquise ou explore a biblioteca..." maxLength={100} required /></label><div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-border bg-background p-2">{catalogLoading ? <p className="px-2 py-3 text-xs text-muted-foreground">Carregando biblioteca de exercícios...</p> : null}{catalogError ? <p className="px-2 py-3 text-xs text-destructive">Não foi possível carregar a biblioteca. Confira sua conexão e atualize a página.</p> : null}{!catalogLoading && !catalogError ? <p className="px-2 pb-2 text-[11px] text-muted-foreground">{exercise.name.trim() ? "Resultados da pesquisa" : "Biblioteca completa"} · {catalogResults.length} encontrados · {Math.min(visibleCatalogExercises.length, catalogResults.length)} exibidos</p> : null}{visibleCatalogExercises.map((item) => <button type="button" key={item.id} onClick={() => chooseCatalogExercise(item)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-xs hover:bg-accent">{item.imageMain || item.imageStart ? <img src={item.imageMain || item.imageStart} alt="" loading="lazy" className="size-12 rounded-md object-contain bg-white" /> : <span className="size-12 shrink-0 rounded-md bg-muted" />}<span className="min-w-0 flex-1"><span className="block font-medium">{item.name}</span><span className="text-muted-foreground">{item.equipment} · {item.difficulty}</span></span><span className="text-primary">Selecionar</span></button>)}{!catalogLoading && !catalogError && catalogResults.length === 0 ? <p className="px-2 py-2 text-xs text-muted-foreground">Nenhum resultado. Tente outro termo ou cadastre o nome manualmente.</p> : null}{!catalogLoading && !catalogError && visibleCatalogExercises.length < catalogResults.length ? <Button type="button" variant="outline" size="sm" className="mt-2 w-full" onClick={() => setCatalogVisibleCount((count) => count + 30)}>Mostrar mais exercícios ({catalogResults.length - visibleCatalogExercises.length} restantes)</Button> : null}</div>
                  <div className="grid grid-cols-2 gap-2"><label className="space-y-1 text-xs"><span>Séries</span><Input type="number" min="1" max="20" value={exercise.sets ?? 3} onChange={(e) => setExercise({ ...exercise, sets: Number(e.target.value) })} /></label><label className="space-y-1 text-xs"><span>Repetições</span><Input type="number" min="1" max="200" value={exercise.reps ?? 10} onChange={(e) => setExercise({ ...exercise, reps: Number(e.target.value) })} /></label><label className="space-y-1 text-xs"><span>Duração (segundos)</span><Input type="number" min="1" max="3600" value={exercise.durationSeconds ?? 30} onChange={(e) => setExercise({ ...exercise, durationSeconds: Number(e.target.value) })} /></label><label className="space-y-1 text-xs"><span>Pausa (segundos)</span><Input type="number" min="0" max="1800" value={exercise.restSeconds ?? 60} onChange={(e) => setExercise({ ...exercise, restSeconds: Number(e.target.value) })} /></label></div>
                  <label className="block space-y-1 text-xs"><span>Orientações</span><textarea className="min-h-16 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" value={exercise.instructions ?? ""} onChange={(e) => setExercise({ ...exercise, instructions: e.target.value })} placeholder="Anotações sobre a execução..." maxLength={1000} /></label>{exercise.name.trim() ? ((exercise.imageStart || exercise.imagePeak || exercise.imageMain) ? <ExerciseCatalogDemo exercise={exercise} /> : findCatalogExercise(exercise.name) ? <ExerciseCatalogDemo exercise={findCatalogExercise(exercise.name)!} /> : null) : null}
                  <div className="flex gap-2"><Button type="submit" size="sm" className="flex-1"><Plus className="mr-1 size-3.5" /> {editingExercise === null ? "Adicionar" : "Atualizar exercício"}</Button>{editingExercise !== null ? <Button type="button" size="sm" variant="outline" onClick={() => { setExercise(emptyExercise()); setEditingExercise(null); }}>Cancelar</Button> : null}</div>
                </form>
              </div>
              <Button type="button" className="w-full" disabled={saving} onClick={() => void savePlan()}>{saving ? "Salvando..." : <><Save className="mr-2 size-4" /> {editingId ? "Salvar treino" : "Criar treino"}</>}</Button>
              <p className="mt-3 text-[11px] text-muted-foreground">Ilustrações e dados dos exercícios: <a href="https://repdb.co" target="_blank" rel="noreferrer nofollow" className="text-primary underline underline-offset-2">Exercise data by RepDB (repdb.co)</a>.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  </AppShell>;
}

function CardioTracker({ activityName }: { activityName: string }) {
  const isWalking = /caminhada|caminhar|walking/i.test(activityName) && !/corrida/i.test(activityName);
  const [paceMinutes, setPaceMinutes] = useState(isWalking ? 12 : 8);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [running]);

  const elapsed = elapsedMs + (running && startedAt !== null ? Math.max(0, now - startedAt) : 0);
  const totalSeconds = Math.floor(elapsed / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const timeLabel = [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
  const safePace = Math.max(3, Math.min(30, Number.isFinite(paceMinutes) ? paceMinutes : (isWalking ? 12 : 8)));
  const estimatedKm = totalSeconds / (safePace * 60);

  function toggleTimer() {
    if (running) {
      setElapsedMs(elapsed);
      setStartedAt(null);
      setRunning(false);
    } else {
      setStartedAt(Date.now());
      setNow(Date.now());
      setRunning(true);
    }
  }

  function resetTimer() {
    setRunning(false);
    setStartedAt(null);
    setElapsedMs(0);
    setNow(Date.now());
  }

  return (
    <div className="mt-3 rounded-xl border border-primary/20 bg-primary-soft/20 p-3">
      <div className="flex items-center gap-2">
        <Clock3 className="size-4 text-primary-glow" />
        <p className="text-sm font-semibold">Corrida e caminhada</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border bg-background/70 p-3">
          <p className="text-[11px] text-muted-foreground">Tempo</p>
          <p className="mt-1 font-display text-xl font-bold tabular-nums">{timeLabel}</p>
        </div>
        <div className="rounded-lg border border-border bg-background/70 p-3">
          <p className="text-[11px] text-muted-foreground">Distância estimada</p>
          <p className="mt-1 font-display text-xl font-bold tabular-nums">{estimatedKm.toFixed(2).replace(".", ",")} <span className="text-xs font-medium">km</span></p>
        </div>
      </div>
      <label className="mt-3 block space-y-1 text-xs">
        <span className="font-medium">Ritmo médio (minutos por km)</span>
        <Input type="number" min="3" max="30" step="0.5" value={paceMinutes} onChange={(event) => setPaceMinutes(Number(event.target.value))} />
      </label>
      <div className="mt-3 flex gap-2">
        <Button type="button" size="sm" className="flex-1" onClick={toggleTimer}>
          {running ? <><Pause className="mr-1 size-3.5" /> Pausar</> : <><Play className="mr-1 size-3.5" /> {elapsedMs > 0 ? "Continuar" : "Iniciar"}</>}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={resetTimer} disabled={elapsedMs === 0 && !running}>
          <RotateCcw className="mr-1 size-3.5" /> Zerar
        </Button>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">A distância é estimada pelo tempo e pelo ritmo informado. Não usa GPS nem mede passos; ajuste o ritmo para aproximar o resultado da atividade.</p>
    </div>
  );
}

