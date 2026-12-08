import { t } from "@/i18n/pt-BR";
import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock3, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { EmptyState } from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createRoutineBlock,
  deleteRoutineBlock,
  fetchRoutineBlocks,
  updateRoutineBlock,
  type RoutineBlockInput,
} from "@/services/routine";

export const Route = createFileRoute("/_authenticated/rotina")({
  head: () => ({ meta: [{ title: t.pageMetadata.routine.title }, { name: "description", content: t.pageMetadata.routine.description }, { property: "og:title", content: t.pageMetadata.routine.title }, { property: "og:description", content: t.pageMetadata.routine.description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: RoutinePage,
});

const WEEKDAYS = [
  { value: 0, label: "Dom", full: "Domingo" },
  { value: 1, label: "Seg", full: "Segunda-feira" },
  { value: 2, label: "Ter", full: "Terça-feira" },
  { value: 3, label: "Qua", full: "Quarta-feira" },
  { value: 4, label: "Qui", full: "Quinta-feira" },
  { value: 5, label: "Sex", full: "Sexta-feira" },
  { value: 6, label: "Sáb", full: "Sábado" },
];
const CATEGORIES = [
  ["pessoal", "Pessoal"], ["trabalho", "Trabalho"], ["estudos", "Estudos"],
  ["projetos", "Projetos"], ["ideias", "Ideias"], ["financeiro", "Financeiro"],
  ["casa", "Casa"], ["saude", "Saúde"], ["lazer", "Lazer"],
  ["descanso", "Descanso"], ["refeicao", "Refeição"], ["outros", "Outros"],
] as const;
const controlClass = "h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

type Draft = RoutineBlockInput & { itemsText: string };
const emptyDraft = (): Draft => ({
  title: "", start_time: "08:00", end_time: "09:00", category: "pessoal",
  weekdays: [1, 2, 3, 4, 5], items: [], itemsText: "",
});

function RoutinePage() {
  const queryClient = useQueryClient();
  const { data: blocks = [], isLoading, isError } = useQuery({
    queryKey: ["routine-blocks"],
    queryFn: fetchRoutineBlocks,
  });
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterDay, setFilterDay] = useState("all");
  const [saving, setSaving] = useState(false);

  const visibleBlocks = useMemo(() => {
    const filtered = filterDay === "all"
      ? blocks
      : blocks.filter((block) => block.weekdays.includes(Number(filterDay)));
    return [...filtered].sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [blocks, filterDay]);

  function updateDraft<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function startNew() {
    setEditingId(null);
    setDraft(emptyDraft());
  }

  function startEdit(block: (typeof blocks)[number]) {
    setEditingId(block.id);
    setDraft({
      title: block.title,
      start_time: block.start_time.slice(0, 5),
      end_time: block.end_time?.slice(0, 5) ?? "",
      category: block.category,
      weekdays: block.weekdays,
      items: block.items,
      itemsText: block.items.join("\n"),
    });
  }

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["routine-blocks"] }),
      queryClient.invalidateQueries({ queryKey: ["day-overview"] }),
    ]);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim()) {
      toast.error("Dê um nome para essa atividade.");
      return;
    }
    if (!draft.start_time || (draft.end_time && draft.end_time <= draft.start_time)) {
      toast.error("O horário final precisa ser depois do horário inicial.");
      return;
    }
    if (draft.weekdays.length === 0) {
      toast.error("Escolha pelo menos um dia da semana.");
      return;
    }

    setSaving(true);
    const payload: RoutineBlockInput = {
      title: draft.title.trim(),
      start_time: draft.start_time,
      end_time: draft.end_time || null,
      category: draft.category,
      weekdays: [...draft.weekdays].sort((a, b) => a - b),
      items: draft.itemsText.split("\n").map((item) => item.trim()).filter(Boolean),
    };
    try {
      if (editingId) await updateRoutineBlock(editingId, payload);
      else await createRoutineBlock(payload, blocks.length + 1);
      await refresh();
      toast.success(editingId ? "Atividade atualizada." : "Atividade adicionada à rotina.");
      startNew();
    } catch {
      toast.error("Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Deseja excluir esta atividade da sua rotina?")) return;
    try {
      await deleteRoutineBlock(id);
      await refresh();
      if (editingId === id) startNew();
      toast.success("Atividade excluída.");
    } catch {
      toast.error("Não foi possível excluir esta atividade.");
    }
  }

  const dayDescription = (days: number[]) => days.length === 7
    ? "Todos os dias"
    : WEEKDAYS.filter((day) => days.includes(day.value)).map((day) => day.full).join(", ");

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl animate-rise">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-primary-glow"><CalendarDays className="size-4" /> Organização pessoal</p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Minha rotina</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Monte seus próprios horários. Adicione atividades, escolha os dias e ajuste tudo quando quiser.</p>
          </div>
          <Button onClick={startNew}><Plus className="mr-2 size-4" /> Nova atividade</Button>
        </div>

        <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="surface-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Atividades cadastradas</h2>
                <p className="mt-1 text-xs text-muted-foreground">{blocks.length} {blocks.length === 1 ? "atividade" : "atividades"} na sua rotina</p>
              </div>
              <select aria-label="Filtrar por dia" className={controlClass + " w-auto min-w-40"} value={filterDay} onChange={(event) => setFilterDay(event.target.value)}>
                <option value="all">Todos os dias</option>
                {WEEKDAYS.map((day) => <option key={day.value} value={day.value}>{day.full}</option>)}
              </select>
            </div>

            {isLoading ? <p className="py-12 text-center text-sm text-muted-foreground">Carregando sua rotina...</p> : null}
            {isError ? <p className="py-12 text-center text-sm text-destructive">Não foi possível carregar sua rotina. Atualize a página.</p> : null}
            {!isLoading && !isError && visibleBlocks.length === 0 ? (
              <EmptyState className="mt-6" icon={<CalendarDays />} title="Sua rotina está livre por aqui" text="Adicione sua primeira atividade e comece a organizar seus horários." />
            ) : null}

            <div className="mt-5 space-y-3">
              {visibleBlocks.map((block) => (
                <article key={block.id} className="rounded-xl border border-border bg-background/50 p-4 transition hover:border-primary/40">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-glow"><Clock3 className="size-5" /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{block.title}</h3>
                        <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">{CATEGORIES.find(([value]) => value === block.category)?.[1] ?? block.category}</span>
                      </div>
                      <p className="mt-1 text-sm tabular-nums text-primary-glow">{block.start_time.slice(0, 5)}{block.end_time ? " – " + block.end_time.slice(0, 5) : " – sem horário final"}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{dayDescription(block.weekdays)}</p>
                      {block.items.length > 0 ? <p className="mt-2 whitespace-pre-line text-xs text-muted-foreground">{block.items.join(" · ")}</p> : null}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button type="button" size="icon" variant="ghost" aria-label={"Editar " + block.title} onClick={() => startEdit(block)}><Pencil className="size-4" /></Button>
                      <Button type="button" size="icon" variant="ghost" aria-label={"Excluir " + block.title} onClick={() => handleDelete(block.id)}><Trash2 className="size-4 text-destructive" /></Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside className="surface-card h-fit p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">{editingId ? "Editar atividade" : "Nova atividade"}</h2>
                <p className="mt-1 text-xs text-muted-foreground">Preencha os detalhes do seu bloco.</p>
              </div>
              {editingId ? <Button type="button" size="icon" variant="ghost" aria-label="Cancelar edição" onClick={startNew}><X className="size-4" /></Button> : null}
            </div>
            <form className="mt-5 space-y-4" onSubmit={handleSave}>
              <label className="block space-y-2 text-sm"><span className="font-medium">Nome da atividade</span><Input value={draft.title} onChange={(event) => updateDraft("title", event.target.value)} placeholder="Ex.: Estudar, trabalhar, caminhar..." maxLength={120} required /></label>
              <label className="block space-y-2 text-sm"><span className="font-medium">Categoria</span><select className={controlClass} value={draft.category} onChange={(event) => updateDraft("category", event.target.value)}>{CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-2 text-sm"><span className="font-medium">Início</span><Input type="time" value={draft.start_time} onChange={(event) => updateDraft("start_time", event.target.value)} required /></label>
                <label className="block space-y-2 text-sm"><span className="font-medium">Fim</span><Input type="time" value={draft.end_time ?? ""} onChange={(event) => updateDraft("end_time", event.target.value)} /></label>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Dias da semana</p>
                <div className="grid grid-cols-4 gap-2">
                  {WEEKDAYS.map((day) => {
                    const selected = draft.weekdays.includes(day.value);
                    return <button key={day.value} type="button" aria-pressed={selected} onClick={() => updateDraft("weekdays", selected ? draft.weekdays.filter((value) => value !== day.value) : [...draft.weekdays, day.value])} className={"rounded-lg border px-2 py-2 text-xs font-medium transition " + (selected ? "border-primary bg-primary-soft text-foreground" : "border-border text-muted-foreground hover:bg-muted/50")}>{day.label}</button>;
                  })}
                </div>
                <button type="button" className="text-xs font-medium text-primary-glow hover:underline" onClick={() => updateDraft("weekdays", [0, 1, 2, 3, 4, 5, 6])}>Selecionar todos os dias</button>
              </div>
              <label className="block space-y-2 text-sm"><span className="font-medium">Detalhes ou etapas (opcional)</span><textarea className="min-h-24 w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" value={draft.itemsText} onChange={(event) => updateDraft("itemsText", event.target.value)} placeholder={"Uma etapa por linha\nEx.: Preparar materiais"} maxLength={2000} /></label>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1" disabled={saving}>{saving ? "Salvando..." : <><Save className="mr-2 size-4" /> {editingId ? "Salvar alterações" : "Adicionar à rotina"}</>}</Button>
                {editingId ? <Button type="button" variant="outline" onClick={startNew} disabled={saving}>Cancelar</Button> : null}
              </div>
            </form>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
