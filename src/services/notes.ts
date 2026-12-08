import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

type GoalRow = Database["public"]["Tables"]["goals"]["Row"];
export type Note = {
  id: string;
  user_id: string;
  type: "nota" | "diario";
  title: string;
  content: string;
  category: string;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};
export type NoteInput = Pick<Note, "title" | "content" | "type" | "category" | "is_favorite">;

function toNote(row: GoalRow): Note {
  const metadata = row.milestones && typeof row.milestones === "object" && !Array.isArray(row.milestones)
    ? row.milestones as { category?: unknown; is_favorite?: unknown }
    : {};
  return {
    id: row.id,
    user_id: row.user_id,
    type: row.category === "diario" ? "diario" : "nota",
    title: row.title,
    content: row.description,
    category: typeof metadata.category === "string" ? metadata.category : "Pessoal",
    is_favorite: metadata.is_favorite === true,
    created_at: row.created_at,
    updated_at: row.updated_at,
    deleted_at: row.deleted_at,
  };
}

// Reaproveita a tabela goals já existente no banco integrado do Órbita.
// Assim, Anotações e diário não dependem de uma tabela/migração nova.
export async function fetchNotes(): Promise<Note[]> {
  const { data, error } = await supabase
    .from("goals")
    .select("*")
    .in("category", ["anotacao", "diario"])
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(toNote);
}

export async function saveNote(input: NoteInput, id?: string) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("not_authenticated");

  const payload = {
    title: input.title.trim(),
    description: input.content.trim(),
    category: input.type === "diario" ? "diario" : "anotacao",
    deadline: null,
    progress: 0,
    milestones: {
      category: input.category,
      is_favorite: input.is_favorite,
    } as unknown as NonNullable<Json>,
  };
  const result = id
    ? await supabase.from("goals").update(payload).eq("id", id)
    : await supabase.from("goals").insert({ ...payload, user_id: auth.user.id });
  if (result.error) throw result.error;
}

export async function deleteNote(id: string) {
  const { error } = await supabase
    .from("goals")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}
