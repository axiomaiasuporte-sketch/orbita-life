import { t } from "@/i18n/pt-BR";
import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, CalendarDays, Check, Circle, ClipboardList, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { EmptyState } from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteStudySubject,
  fetchStudySubjects,
  saveStudySubject,
  type StudyInput,
  type StudySubject,
  type StudyTopic,
} from "@/services/studies";

export const Route = createFileRoute("/_authenticated/estudos")({
  head: () => ({ meta: [{ title: t.pageMetadata.studies.title }, { name: "description", content: t.pageMetadata.studies.description }, { property: "og:title", content: t.pageMetadata.studies.title }, { property: "og:description", content: t.pageMetadata.studies.description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: StudiesPage,
});

const emptyDraft = (): StudyInput => ({ title: "", description: "", deadline: "", topics: [] });

function StudiesPage() {
  const queryClient = useQueryClient();
  const { data: subjects = [], isLoading, isError } = useQuery({
    queryKey: ["study-subjects"],
    queryFn: fetchStudySubjects,
  });
  const [draft, setDraft] = useState<StudyInput>(emptyDraft);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [newTopic, setNewTopic] = useState("");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const visible = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("pt-BR");
    return subjects.filter((subject) =>
      !q || subject.title.toLocaleLowerCase("pt-BR").includes(q) ||
      subject.description.toLocaleLowerCase("pt-BR").includes(q) ||
      subject.topics.some((topic) => topic.title.toLocaleLowerCase("pt-BR").includes(q))
    );
  }, [subjects, search]);

  function reset() {
    setDraft(emptyDraft());
    setEditingId(undefined);
    setNewTopic("");
  }

  function edit(subject: StudySubject) {
    setEditingId(subject.id);
    setDraft({
      title: subject.title,
      description: subject.description,
      deadline: subject.deadline ?? "",
      topics: subject.topics.map((topic) => ({ ...topic })),
    });
    setNewTopic("");
  }

  function addTopic() {
    const title = newTopic.trim();
    if (!title) return;
    setDraft((current) => ({
      ...current,
      topics: [...current.topics, { id: crypto.randomUUID(), title, done: false }],
    }));
    setNewTopic("");
  }

  function toggleTopic(id: string) {
    setDraft((current) => ({
      ...current,
      topics: current.topics.map((topic) => topic.id === id ? { ...topic, done: !topic.done } : topic),
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim()) {
      toast.error("Informe o nome da matéria ou objetivo.");
      return;
    }
    setSaving(true);
    try {
      await saveStudySubject(draft, editingId);
      await queryClient.invalidateQueries({ queryKey: ["study-subjects"] });
      toast.success(editingId ? "Matéria atualizada." : "Matéria adicionada.");
      reset();
    } catch {
      toast.error("Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(subject: StudySubject) {
    if (!window.confirm("Deseja excluir esta matéria e sua lista de conteúdos?")) return;
    try {
      await deleteStudySubject(subject.id);
      await queryClient.invalidateQueries({ queryKey: ["study-subjects"] });
      if (editingId === subject.id) reset();
      toast.success("Matéria excluída.");
    } catch {
      toast.error("Não foi possível excluir esta matéria.");
    }
  }

  const totalTopics = subjects.reduce((sum, subject) => sum + subject.topics.length, 0);
  const completedTopics = subjects.reduce((sum, subject) => sum + subject.topics.filter((topic) => topic.done).length, 0);
  const overallProgress = totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0;
  const draftProgress = draft.topics.length
    ? Math.round((draft.topics.filter((topic) => topic.done).length / draft.topics.length) * 100)
    : 0;

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl animate-rise space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-primary-glow"><BookOpen className="size-4" /> Desenvolvimento pessoal</p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Estudos</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Organize suas matérias, divida o aprendizado em conteúdos e acompanhe seu progresso.</p>
          </div>
          <Button onClick={reset}><Plus className="mr-2 size-4" /> Nova matéria</Button>
        </header>

        <section className="grid gap-3 sm:grid-cols-3">
          <div className="surface-card p-4"><p className="text-xs text-muted-foreground">Matérias</p><p className="mt-1 text-2xl font-semibold">{subjects.length}</p></div>
          <div className="surface-card p-4"><p className="text-xs text-muted-foreground">Conteúdos concluídos</p><p className="mt-1 text-2xl font-semibold">{completedTopics} / {totalTopics}</p></div>
          <div className="surface-card p-4"><p className="text-xs text-muted-foreground">Progresso geral</p><p className="mt-1 text-2xl font-semibold">{overallProgress}%</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: overallProgress + "%" }} /></div></div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.85fr)]">
          <form onSubmit={submit} className="surface-card space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div><h2 className="font-semibold">{editingId ? "Editar matéria" : "Nova matéria"}</h2><p className="mt-1 text-xs text-muted-foreground">Cadastre uma matéria ou um objetivo de aprendizagem.</p></div>
              {editingId && <Button type="button" size="icon" variant="ghost" aria-label="Cancelar edição" onClick={reset}><X className="size-4" /></Button>}
            </div>
            <label className="block space-y-1.5 text-sm"><span className="text-muted-foreground">Matéria ou objetivo</span><Input maxLength={160} value={draft.title} onChange={(e) => setDraft((v) => ({ ...v, title: e.target.value }))} placeholder="Ex.: Matemática, Inglês, Programação..." /></label>
            <label className="block space-y-1.5 text-sm"><span className="text-muted-foreground">Descrição (opcional)</span><Textarea rows={3} maxLength={5000} value={draft.description} onChange={(e) => setDraft((v) => ({ ...v, description: e.target.value }))} placeholder="O que você quer aprender nesta matéria?" /></label>
            <label className="block space-y-1.5 text-sm"><span className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-4" /> Data-alvo (opcional)</span><Input type="date" value={draft.deadline ?? ""} onChange={(e) => setDraft((v) => ({ ...v, deadline: e.target.value }))} /></label>

            <div className="space-y-3 rounded-xl border border-border bg-background/40 p-4">
              <div><h3 className="text-sm font-semibold">Conteúdos</h3><p className="mt-1 text-xs text-muted-foreground">Adicione tópicos e marque cada um quando concluir.</p></div>
              <div className="flex gap-2"><Input value={newTopic} maxLength={160} onChange={(e) => setNewTopic(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTopic(); } }} placeholder="Ex.: Frações, verbos, funções..." /><Button type="button" size="icon" onClick={addTopic} aria-label="Adicionar conteúdo"><Plus className="size-4" /></Button></div>
              {draft.topics.length > 0 ? <ul className="space-y-2">{draft.topics.map((topic) => <li key={topic.id} className="flex items-center gap-2 rounded-lg border border-border/70 px-3 py-2"><button type="button" className="text-primary-glow" aria-label={topic.done ? "Marcar como pendente" : "Marcar como concluído"} onClick={() => toggleTopic(topic.id)}>{topic.done ? <Check className="size-4" /> : <Circle className="size-4" />}</button><span className={"min-w-0 flex-1 text-sm " + (topic.done ? "text-muted-foreground line-through" : "")}>{topic.title}</span><button type="button" className="text-muted-foreground hover:text-destructive" aria-label={"Remover " + topic.title} onClick={() => setDraft((v) => ({ ...v, topics: v.topics.filter((item) => item.id !== topic.id) }))}><X className="size-4" /></button></li>)}</ul> : <p className="text-xs text-muted-foreground">Nenhum conteúdo adicionado ainda.</p>}
              <div><div className="flex justify-between text-xs text-muted-foreground"><span>Progresso desta matéria</span><span>{draftProgress}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: draftProgress + "%" }} /></div></div>
            </div>
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}><Save className="mr-2 size-4" />{saving ? "Salvando..." : "Salvar matéria"}</Button><Button type="button" variant="outline" onClick={reset}>Limpar</Button></div>
          </form>

          <div className="space-y-4">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar matérias e conteúdos..." />
            {isLoading ? <div className="surface-card p-6 text-sm text-muted-foreground">Carregando seus estudos...</div>
            : isError ? <div className="rounded-xl border border-destructive/30 p-6 text-sm text-destructive">Não foi possível carregar seus estudos. Atualize a página.</div>
            : visible.length === 0 ? <EmptyState icon={<ClipboardList />} title="Nenhuma matéria cadastrada" text="Adicione sua primeira matéria e organize os conteúdos que deseja estudar." />
            : <div className="space-y-3">{visible.map((subject) => {
              const done = subject.topics.filter((topic: StudyTopic) => topic.done).length;
              const progress = subject.topics.length ? Math.round((done / subject.topics.length) * 100) : subject.progress;
              return <article key={subject.id} className="surface-card p-4">
                <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words font-semibold">{subject.title}</h3>{subject.description && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{subject.description}</p>}{subject.deadline && <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="size-3.5" /> Até {new Date(subject.deadline + "T12:00:00").toLocaleDateString("pt-BR")}</p>}</div><div className="flex shrink-0 gap-1"><Button size="icon" variant="ghost" aria-label="Editar matéria" onClick={() => edit(subject)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label="Excluir matéria" onClick={() => remove(subject)}><Trash2 className="size-4 text-destructive" /></Button></div></div>
                <div className="mt-4"><div className="flex justify-between text-xs text-muted-foreground"><span>{done} de {subject.topics.length} conteúdos concluídos</span><span>{progress}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: progress + "%" }} /></div></div>
                {subject.topics.length > 0 && <ul className="mt-3 space-y-1.5">{subject.topics.map((topic) => <li key={topic.id} className="flex items-center gap-2 text-sm">{topic.done ? <Check className="size-4 text-primary-glow" /> : <Circle className="size-4 text-muted-foreground" />}<span className={topic.done ? "text-muted-foreground line-through" : ""}>{topic.title}</span></li>)}</ul>}
              </article>;
            })}</div>}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
