export type ExerciseCatalogItem = {
  id: string;
  name: string;
  nameEnglish: string;
  nameSpanish: string;
  description: string;
  instructions: string[];
  tips: string[];
  category: string;
  difficulty: string;
  equipment: string;
  bodyPart: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  imageStart?: string;
  imagePeak?: string;
  imageMain?: string;
};

type RepDbExercise = {
  id: string;
  name_en?: string;
  name_es?: string;
  description_en?: string;
  description_es?: string;
  instructions_en?: string[];
  instructions_es?: string[];
  tips_en?: string[];
  tips_es?: string[];
  category?: string;
  difficulty?: string;
  equipment?: string;
  body_part?: string;
  primary_muscles?: string[];
  secondary_muscles?: string[];
  images?: { flat?: { start?: string; peak?: string; main?: string } };
};

type RepDbResponse = { count?: number; exercises?: RepDbExercise[] };

const DATA_URL = "https://exercise-dataset.com/exercises.json";
const IMAGE_BASE = "https://raw.githubusercontent.com/RepDB/exercise-dataset/main/";

function imageUrl(path?: string) {
  return path ? new URL(path.replace(/^\//, ""), IMAGE_BASE).toString() : undefined;
}

function toCatalogItem(item: RepDbExercise): ExerciseCatalogItem {
  const flat = item.images?.flat;
  return {
    id: item.id,
    name: item.name_es || item.name_en || item.id,
    nameEnglish: item.name_en || item.id,
    nameSpanish: item.name_es || item.name_en || item.id,
    description: item.description_es || item.description_en || "",
    instructions: item.instructions_es?.length ? item.instructions_es : (item.instructions_en || []),
    tips: item.tips_es?.length ? item.tips_es : (item.tips_en || []),
    category: item.category || "other",
    difficulty: item.difficulty || "beginner",
    equipment: item.equipment || "Sem equipamento",
    bodyPart: item.body_part || "",
    primaryMuscles: item.primary_muscles || [],
    secondaryMuscles: item.secondary_muscles || [],
    imageStart: imageUrl(flat?.start),
    imagePeak: imageUrl(flat?.peak),
    imageMain: imageUrl(flat?.main),
  };
}

export async function fetchExerciseCatalog(): Promise<ExerciseCatalogItem[]> {
  const response = await fetch(DATA_URL, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Não foi possível carregar a biblioteca de exercícios.");
  const data = await response.json() as RepDbResponse;
  if (!Array.isArray(data.exercises) || data.exercises.length === 0) {
    throw new Error("A biblioteca de exercícios retornou vazia.");
  }
  return data.exercises.map(toCatalogItem);
}

export function normalizeExerciseName(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function searchExerciseCatalog(items: ExerciseCatalogItem[], query: string) {
  const normalized = normalizeExerciseName(query);
  if (!normalized) return items.slice(0, 30);
  const aliases = EXERCISE_ALIASES[normalized] || [];
  return items.filter((item) =>
    [item.name, item.nameEnglish, item.nameSpanish, item.id.replace(/-/g, " ")]
      .some((value) => normalizeExerciseName(value).includes(normalized)) ||
    aliases.some((alias) => item.id.includes(alias)) ||
    normalizeExerciseName(item.description).includes(normalized) ||
    normalizeExerciseName(item.equipment).includes(normalized) ||
    item.primaryMuscles.some((muscle) => normalizeExerciseName(muscle.replace(/_/g, " ")).includes(normalized))
  ).slice(0, 30);
}

const EXERCISE_ALIASES: Record<string, string[]> = {
  "agachamento": ["bodyweight-squat", "squat"],
  "agachamento livre": ["bodyweight-squat", "squat"],
  "ponte de gluteos": ["glute-bridge", "hip-bridge", "bridge"],
  "elevacao pelvica": ["glute-bridge", "hip-bridge", "bridge"],
  "afundo": ["lunge", "bodyweight-reverse-lunge", "forward-lunge", "reverse-lunge"],
  "afundo ou sentar e levantar": ["lunge", "bodyweight-reverse-lunge", "forward-lunge", "reverse-lunge", "sit-to-stand"],
  "sentar e levantar": ["sit-to-stand", "chair-squat", "box-squat"],
  "flexao": ["push-up", "pushup"],
  "flexoes": ["push-up", "pushup"],
  "flexao de braco": ["push-up", "pushup"],
  "flexoes de braco": ["push-up", "pushup"],
  "flexao inclinada": ["incline-push-up", "incline-pushup", "push-up"],
  "flexao inclinada na parede": ["wall-push-up", "incline-push-up", "push-up"],
  "chest press com elastico": ["band-chest-press", "resistance-band-chest-press", "chest-press"],
  "supino com elastico": ["band-chest-press", "resistance-band-chest-press", "chest-press"],
  "triceps com elastico": ["band-triceps-extension", "triceps-band", "banded-triceps-extension", "triceps-extension"],
  "triceps com faixa elastica": ["band-triceps-extension", "triceps-band", "banded-triceps-extension", "triceps-extension"],
  "flexao diamante": ["diamond-push-up", "diamond-pushup", "push-up"],
  "barra fixa": ["pull-up", "pullup", "chin-up"],
  "puxada": ["lat-pulldown", "pulldown", "pull-down"],
  "remada": ["row", "bent-over-row", "seated-row", "band-row"],
  "remada com elastico": ["banded-standing-row", "band-row", "resistance-band-row", "seated-band-row"],
  "remada elastica": ["band-row", "resistance-band-row", "seated-band-row"],
  "rosca biceps": ["bicep-curl", "band-bicep-curl", "resistance-band-bicep-curl"],
  "rosca de biceps": ["bicep-curl", "band-bicep-curl", "resistance-band-bicep-curl"],
  "desenvolvimento de ombros": ["banded-overhead-press", "dumbbell-shoulder-press", "machine-shoulder-press"],
  "desenvolvimento ombros": ["banded-overhead-press", "dumbbell-shoulder-press", "machine-shoulder-press"],
  "pull apart": ["band-pull-apart"],
  "pull-apart": ["band-pull-apart"],
  "separacao de banda elastica": ["band-pull-apart"],
  "prancha": ["plank"],
  "abdominal": ["crunch", "sit-up", "abdominal"],
  "abdominal bicicleta": ["bicycle-crunch", "bicycle"],
  "polichinelo": ["jumping-jack", "jumpingjack"],
  "burpee": ["burpee"],
  "corrida": ["running", "run"],
  "panturrilha": ["calf-raise", "calf"],
  "bird dog": ["bird-dog"],
};

export function findCatalogExercise(items: ExerciseCatalogItem[], exerciseName: string) {
  const normalized = normalizeExerciseName(exerciseName);
  const exact = items.find((item) =>
    [item.name, item.nameEnglish, item.nameSpanish, item.id.replace(/-/g, " ")]
      .some((value) => normalizeExerciseName(value) === normalized)
  );
  if (exact) return exact;

  const aliases = EXERCISE_ALIASES[normalized] || [];
  for (const alias of aliases) {
    const found = items.find((item) => item.id === alias || item.id.includes(alias));
    if (found) return found;
  }

  const tokens = normalized.split(" ").filter((token) => token.length > 2);
  if (tokens.length) {
    return items.find((item) => {
      const searchable = normalizeExerciseName([item.id, item.name, item.nameEnglish, item.nameSpanish, item.equipment, ...item.primaryMuscles, ...item.secondaryMuscles].join(" "));
      return tokens.every((token) => searchable.includes(token));
    });
  }
  return undefined;
}
