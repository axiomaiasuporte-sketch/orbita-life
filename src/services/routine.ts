import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type RoutineBlock = Database["public"]["Tables"]["routine_blocks"]["Row"];
export type WeeklyFocus = Database["public"]["Tables"]["weekly_focus"]["Row"];
export type WorkoutPlan = Database["public"]["Tables"]["workout_plans"]["Row"];


/** Everything the home screen needs for a given weekday. RLS limits rows to the signed-in user. */
export async function fetchDayOverview(weekday: number) {
  const [blocks, focus, workouts] = await Promise.all([
    supabase.from("routine_blocks").select("*").is("deleted_at", null).contains("weekdays", [weekday]).order("start_time"),
    supabase.from("weekly_focus").select("*").is("deleted_at", null).eq("weekday", weekday).order("sort_order"),
    supabase.from("workout_plans").select("*").is("deleted_at", null).eq("weekday", weekday).order("sort_order"),
  ]);
  if (blocks.error) throw blocks.error;
  if (focus.error) throw focus.error;
  if (workouts.error) throw workouts.error;
  return { blocks: blocks.data, focus: focus.data, workouts: workouts.data };
}

export const dayOverviewQuery = (weekday: number) =>
  queryOptions({ queryKey: ["day-overview", weekday], queryFn: () => fetchDayOverview(weekday) });


export type RoutineBlockInput = {
  title: string;
  start_time: string;
  end_time: string | null;
  category: string;
  weekdays: number[];
  items: string[];
};

export async function fetchRoutineBlocks() {
  const { data, error } = await supabase
    .from("routine_blocks")
    .select("*")
    .is("deleted_at", null)
    .order("start_time")
    .order("sort_order");
  if (error) throw error;
  return data;
}

export async function createRoutineBlock(input: RoutineBlockInput, sortOrder: number) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("not_authenticated");
  const { error } = await supabase.from("routine_blocks").insert({
    ...input,
    user_id: auth.user.id,
    sort_order: sortOrder,
  });
  if (error) throw error;
}

export async function updateRoutineBlock(id: string, input: RoutineBlockInput) {
  const { error } = await supabase.from("routine_blocks").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteRoutineBlock(id: string) {
  const { error } = await supabase
    .from("routine_blocks")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}


export type WorkoutExercise = {
  name: string;
  optional?: boolean;
  sets?: number;
  reps?: number;
  durationSeconds?: number;
  restSeconds?: number;
  instructions?: string;
  mediaUrl?: string;
  catalogId?: string;
  imageStart?: string;
  imagePeak?: string;
  imageMain?: string;
  description?: string;
  tips?: string[];
  equipment?: string;
  bodyPart?: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
};

export type WorkoutPlanInput = {
  title: string;
  weekday: number;
  kind: string;
  at_time: string | null;
  exercises: WorkoutExercise[];
};

export async function fetchWorkoutPlans() {
  const { data, error } = await supabase
    .from("workout_plans")
    .select("*")
    .is("deleted_at", null)
    .order("weekday")
    .order("sort_order");
  if (error) throw error;
  return data;
}

export async function createWorkoutPlan(input: WorkoutPlanInput, sortOrder: number) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("not_authenticated");
  const { error } = await supabase.from("workout_plans").insert({
    ...input,
    exercises: input.exercises as unknown as NonNullable<Database["public"]["Tables"]["workout_plans"]["Insert"]["exercises"]>,
    user_id: auth.user.id,
    sort_order: sortOrder,
  });
  if (error) throw error;
}

export async function updateWorkoutPlan(id: string, input: WorkoutPlanInput) {
  const { error } = await supabase.from("workout_plans").update({
    ...input,
    exercises: input.exercises as unknown as NonNullable<Database["public"]["Tables"]["workout_plans"]["Update"]["exercises"]>,
  }).eq("id", id);
  if (error) throw error;
}

export async function deleteWorkoutPlan(id: string) {
  const { error } = await supabase
    .from("workout_plans")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}
