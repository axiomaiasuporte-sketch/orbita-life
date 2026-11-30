import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Note = Database["public"]["Tables"]["notes"]["Row"];
export type NoteInput = Pick<Database["public"]["Tables"]["notes"]["Insert"], "title" | "content" | "type" | "category" | "is_favorite">;

export async function fetchNotes() {
  const { data, error } = await supabase.from("notes").select("*").is("deleted_at", null).order("updated_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function saveNote(input: NoteInput, id?: string) {
  if (id) {
    const { error } = await supabase.from("notes").update(input).eq("id", id);
    if (error) throw error;
    return;
  }
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("not_authenticated");
  const { error } = await supabase.from("notes").insert({ ...input, user_id: auth.user.id });
  if (error) throw error;
}

export async function deleteNote(id: string) {
  const { error } = await supabase.from("notes").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}
