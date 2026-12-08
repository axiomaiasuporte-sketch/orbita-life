import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

type GoalRow = Database["public"]["Tables"]["goals"]["Row"];
export type StudyTopic = { id: string; title: string; done: boolean };
export type StudySubject = GoalRow & { topics: StudyTopic[] };
export type StudyInput = {
  title: string;
  description: string;
  deadline: string | null;
  topics: StudyTopic[];
};

function toStudySubject(row: GoalRow): StudySubject {
  const topics = Array.isArray(row.milestones) ? row.milestones : [];
  return {
    ...row,
    topics: topics.filter((item): item is { [key: string]: Json | undefined } =>
      typeof item === "object" && item !== null && !Array.isArray(item)
    ).map((item, index) => ({
      id: typeof item["id"] === "string" ? item["id"] : String(index),
      title: typeof item["title"] === "string" ? item["title"] : "",
      done: item["done"] === true,
    })).filter((topic) => topic.title.trim().length > 0),
  };
}

export async function fetchStudySubjects(): Promise<StudySubject[]> {
  const { data, error } = await supabase
    .from("goals")
    .select("*")
    .eq("category", "estudos")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(toStudySubject);
}

export async function saveStudySubject(input: StudyInput, id?: string) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("not_authenticated");
  const completed = input.topics.filter((topic) => topic.done).length;
  const progress = input.topics.length ? Math.round((completed / input.topics.length) * 100) : 0;
  const payload = {
    title: input.title.trim(),
    description: input.description.trim(),
    deadline: input.deadline || null,
    category: "estudos",
    milestones: input.topics as unknown as NonNullable<Json>,
    progress,
  };
  const result = id
    ? await supabase.from("goals").update(payload).eq("id", id)
    : await supabase.from("goals").insert({ ...payload, user_id: auth.user.id });
  if (result.error) throw result.error;
}

export async function deleteStudySubject(id: string) {
  const { error } = await supabase
    .from("goals")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}
