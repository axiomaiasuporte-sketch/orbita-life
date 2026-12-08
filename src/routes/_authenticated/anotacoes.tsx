import { t } from "@/i18n/pt-BR";
import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Heart, NotebookPen, Pencil, Plus, Search, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { EmptyState } from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchNotes, saveNote, deleteNote, type Note, type NoteInput } from "@/services/notes";

export const Route = createFileRoute("/_authenticated/anotacoes")({
  head: () => ({ meta: [{ title: t.pageMetadata.notes.title }, { name: "description", content: t.pageMetadata.notes.description }, { property: "og:title", content: t.pageMetadata.notes.title }, { property: "og:description", content: t.pageMetadata.notes.description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: NotesPage,
});

const CATEGORIES = ["Pessoal", "Ideias", "Estudos", "Trabalho", "Projetos", "Outros"];
const blank = (): NoteInput => ({ title: "", content: "", type: "nota", category: "Pessoal", is_favorite: false });

function NotesPage() {
  const queryClient = useQueryClient();
  const { data: notes = [], isLoading, isError } = useQuery({ queryKey: ["notes"], queryFn: fetchNotes });
  const [draft, setDraft] = useState<NoteInput>(blank);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"todos" | "nota" | "diario" | "favoritos">("todos");
  const [saving, setSaving] = useState(false);

  const visible = useMemo(() => notes.filter((note) => {
    const matchesFilter = filter === "todos" || (filter === "favoritos" ? note.is_favorite : note.type === filter);
    const q = search.trim().toLocaleLowerCase("pt-BR");
    return matchesFilter && (!q || note.title.toLocaleLowerCase("pt-BR").includes(q) || note.content.toLocaleLowerCase("pt-BR").includes(q));
  }), [notes, filter, search]);

  function reset() { setDraft(blank()); setEditingId(undefined); }
  function edit(note: Note) {
    setEditingId(note.id);
    setDraft({ title: note.title, content: note.content, type: note.type as "nota" | "diario", category: note.category, is_favorite: note.is_favorite });
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim()) { toast.error("Dê um título para sua anotação."); return; }
    setSaving(true);
    try {
      await saveNote({ ...draft, title: draft.title.trim(), content: draft.content.trim() }, editingId);
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast.success(editingId ? "Registro atualizado." : "Registro salvo.");
      reset();
    } catch { toast.error("Não foi possível salvar. Verifique a conexão e tente novamente."); }
    finally { setSaving(false); }
  }
  async function remove(note: Note) {
    if (!window.confirm("Deseja mover este registro para a lixeira?")) return;
    try {
      await deleteNote(note.id);
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
      if (editingId === note.id) reset();
      toast.success("Registro movido para a lixeira.");
    } catch { toast.error("Não foi possível excluir este registro."); }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl animate-rise space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-primary-glow"><NotebookPen className="size-4" /> Espaço pessoal</p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Anotações e diário</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Guarde ideias, registre momentos e organize seus pensamentos em um só lugar.</p>
          </div>
          <Button onClick={reset}><Plus className="mr-2 size-4" /> Novo registro</Button>
        </header>

        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card/70 p-4"><p className="text-xs text-muted-foreground">Registros</p><p className="mt-1 text-2xl font-semibold">{notes.length}</p></div>
          <div className="rounded-xl border border-border bg-card/70 p-4"><p className="text-xs text-muted-foreground">Anotações</p><p className="mt-1 text-2xl font-semibold">{notes.filter(n => n.type === "nota").length}</p></div>
          <div className="rounded-xl border border-border bg-card/70 p-4"><p className="text-xs text-muted-foreground">Diário</p><p className="mt-1 text-2xl font-semibold">{notes.filter(n => n.type === "diario").length}</p></div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.85fr)]">
          <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card/70 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">{editingId ? "Editar registro" : "Novo registro"}</h2>
              {editingId && <Button type="button" variant="ghost" size="icon" onClick={reset}><X className="size-4" /></Button>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm"><span className="text-muted-foreground">Tipo</span><select className="h-11 w-full rounded-lg border border-border bg-background px-3" value={draft.type} onChange={e => setDraft(v => ({...v, type: e.target.value as "nota" | "diario"}))}><option value="nota">Anotação</option><option value="diario">Entrada do diário</option></select></label>
              <label className="space-y-1.5 text-sm"><span className="text-muted-foreground">Categoria</span><select className="h-11 w-full rounded-lg border border-border bg-background px-3" value={draft.category} onChange={e => setDraft(v => ({...v, category: e.target.value}))}>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
            </div>
            <label className="block space-y-1.5 text-sm"><span className="text-muted-foreground">Título</span><Input maxLength={160} value={draft.title} onChange={e => setDraft(v => ({...v, title: e.target.value}))} placeholder="Ex.: Ideia para um novo projeto" /></label>
            <label className="block space-y-1.5 text-sm"><span className="text-muted-foreground">Conteúdo</span><Textarea maxLength={20000} rows={8} value={draft.content} onChange={e => setDraft(v => ({...v, content: e.target.value}))} placeholder="Escreva livremente..." /></label>
            <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={draft.is_favorite} onChange={e => setDraft(v => ({...v, is_favorite: e.target.checked}))} /> Marcar como favorito</label>
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}><Save className="mr-2 size-4" />{saving ? "Salvando..." : "Salvar registro"}</Button><Button type="button" variant="outline" onClick={reset}>Limpar</Button></div>
          </form>

          <div className="space-y-4">
            <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar registros..." /></div>
            <div className="flex flex-wrap gap-2">{(["todos","nota","diario","favoritos"] as const).map(f => <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)}>{f === "todos" ? "Todos" : f === "nota" ? "Anotações" : f === "diario" ? "Diário" : "Favoritos"}</Button>)}</div>
            {isLoading ? <div className="rounded-xl border border-border p-6 text-sm text-muted-foreground">Carregando seus registros...</div>
            : isError ? <div className="rounded-xl border border-destructive/30 p-6 text-sm text-destructive">Não foi possível carregar os registros.</div>
            : visible.length === 0 ? <EmptyState icon={<FileText />} title="Nenhum registro encontrado" text="Crie sua primeira anotação ou entrada no diário para começar." />
            : <div className="space-y-3">{visible.map(note => <article key={note.id} className="rounded-xl border border-border bg-card/70 p-4">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span>{note.type === "diario" ? "Diário" : "Anotação"}</span><span>·</span><span>{note.category}</span>{note.is_favorite && <Heart className="size-3 fill-current text-primary" />}</div><h3 className="mt-1 break-words font-semibold">{note.title}</h3></div>
              <div className="flex shrink-0 gap-1"><Button size="icon" variant="ghost" aria-label="Editar" onClick={() => edit(note)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label="Excluir" onClick={() => remove(note)}><Trash2 className="size-4" /></Button></div></div>
              {note.content && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{note.content}</p>}
              <p className="mt-3 text-[11px] text-muted-foreground">{new Date(note.updated_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</p>
            </article>)}</div>}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
