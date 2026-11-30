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


const PT_TERMS: Record<string, string> = {
  "press de banca": "supino", "press militar": "desenvolvimento de ombros", "peso muerto": "levantamento terra",
  "sentadilla": "agachamento", "flexiones": "flexões", "flexion": "flexão", "dominadas": "barra fixa",
  "remo": "remada", "zancada": "avanço", "puente": "ponte", "elevacion": "elevação",
  "extension": "extensão", "curl": "rosca", "abdominales": "abdominais", "plancha": "prancha",
  "estiramiento": "alongamento", "estiramientos": "alongamentos", "salto": "salto", "saltos": "saltos",
  "sentado": "sentado", "sentada": "sentada", "de pie": "em pé", "con banda": "com elástico",
  "con mancuernas": "com halteres", "con barra": "com barra", "con cable": "na polia",
  "sin equipo": "sem equipamento", "banda elastica": "elástico", "mancuernas": "halteres",
  "barra": "barra", "cable": "polia", "maquina": "máquina", "máquina": "máquina",
  "espalda": "costas", "pecho": "peito", "hombros": "ombros", "piernas": "pernas",
  "gluteos": "glúteos", "glúteos": "glúteos", "biceps": "bíceps", "triceps": "tríceps",
  "antebrazos": "antebraços", "pantorrillas": "panturrilhas", "cuadriceps": "quadríceps",
  "isquiotibiales": "posterior da coxa", "abdominal": "abdômen", "abdomen": "abdômen",
  "principiante": "iniciante", "intermedio": "intermediário", "avanzado": "avançado",
  "fuerza": "força", "cardio": "cardio",
  "equipo": "equipamento", "ninguno": "nenhum", "ninguna": "nenhuma",
  "mantenga": "mantenha", "mantener": "manter", "mantenga la": "mantenha a",
  "comience": "comece", "comenzar": "começar", "comienza": "comece", "coloque": "posicione",
  "coloca": "posicione", "colocar": "posicionar", "agarre": "segure", "sujete": "segure",
  "sostenga": "segure", "sostener": "segurar", "levante": "eleve", "elevar": "elevar",
  "baje": "abaixe", "bajar": "abaixar", "suba": "suba", "subir": "subir",
  "extienda": "estenda", "extender": "estender", "flexione": "flexione", "doble": "dobre",
  "doblar": "dobrar", "gire": "gire", "girar": "girar", "respire": "respire",
  "inhalar": "inspire", "exhalar": "expire", "inhale": "inspire", "exhale": "expire",
  "lentamente": "lentamente", "despacio": "devagar", "hacia": "em direção a",
  "hasta": "até", "mientras": "enquanto", "durante": "durante", "luego": "em seguida",
  "después": "depois", "despues": "depois", "vuelva": "retorne", "volver": "retornar",
  "posición": "posição", "posicion": "posição", "inicial": "inicial", "final": "final",
  "espalda recta": "costas retas", "manteniendo": "mantendo", "mantenga el": "mantenha o",
  "rodillas": "joelhos", "rodilla": "joelho", "codos": "cotovelos", "codo": "cotovelo",
  "brazos": "braços", "brazo": "braço", "pierna": "perna", "pies": "pés", "pie": "pé",
  "hombro": "ombro", "cadera": "quadril", "caderas": "quadris", "suelo": "chão",
  "piso": "chão", "banco": "banco", "cabeza": "cabeça",
  "hacia arriba": "para cima", "hacia abajo": "para baixo", "a continuación": "em seguida",
  "repetir": "repita", "repita": "repita", "repeticiones": "repetições", "veces": "vezes",
  "sin": "sem", "con": "com", "sobre": "sobre", "entre": "entre", "desde": "a partir de",
  "mantenga el cuerpo": "mantenha o corpo", "cuerpo": "corpo", "recto": "reto",
  "recta": "reta", "alineado": "alinhado", "alineada": "alinhada", "controlado": "controlado",
  "controlada": "controlada", "movimiento": "movimento", "movimientos": "movimentos",
  "músculos": "músculos", "musculos": "músculos", "músculo": "músculo",
  "respiración": "respiração", "tensión": "tensão", "rango": "amplitude",
  "completo": "completo", "completa": "completa", "evite": "evite", "evitar": "evitar",
  "no": "não", "un": "um", "una": "uma", "el": "o", "la": "a", "los": "os", "las": "as",
  "y": "e", "o": "ou", "del": "do", "de": "de", "en": "em", "al": "ao",
};

const PT_EXERCISE_NAMES: Record<string, string> = {
  "banded-standing-row": "Remada em pé com elástico",
  "band-pull-apart": "Abertura de braços com elástico",
  "bodyweight-squat": "Agachamento livre",
  "glute-bridge": "Ponte de glúteos",
  "push-up": "Flexão de braços",
  "incline-push-up": "Flexão inclinada",
  "wall-push-up": "Flexão na parede",
  "jumping-jack": "Polichinelo",
  "bird-dog": "Exercício bird dog",
  "bicycle-crunch": "Abdominal bicicleta",
  "plank": "Prancha",
  "forearm-plank": "Prancha com antebraços",
  "reverse-lunge": "Afundo para trás",
  "forward-lunge": "Afundo para frente",
  "resistance-band-chest-press": "Supino com elástico",
  "band-chest-press": "Supino com elástico",
  "band-triceps-extension": "Extensão de tríceps com elástico",
  "band-bicep-curl": "Rosca bíceps com elástico",
  "resistance-band-bicep-curl": "Rosca bíceps com elástico",
  "banded-overhead-press": "Desenvolvimento de ombros com elástico",
};

export function translateExerciseText(value: string): string {
  const phrases = Object.entries(PT_TERMS)
    .filter(([source]) => source.includes(" "))
    .sort(([a], [b]) => b.length - a.length);
  let translatedText = value;
  for (const [source, target] of phrases) {
    translatedText = translatedText.replace(new RegExp(source.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\export function translateExerciseText(value: string): string {
  return value.replace(/[^\\s]+/g, (word) => {
    const key = word.toLocaleLowerCase("es");
    const translated = PT_TERMS[key];
    if (!translated) return word;
    if (word === word.toUpperCase()) return translated.toLocaleUpperCase("pt-BR");
    if (word[0] === word[0].toUpperCase()) return translated[0].toLocaleUpperCase("pt-BR") + translated.slice(1);
    return translated;
  });
}"), "gi"), target);
  }
  return translatedText.replace(/\\p{L}+/gu, (word) => {
    const translated = PT_TERMS[word.toLocaleLowerCase("es")];
    if (!translated) return word;
    if (word === word.toLocaleUpperCase("es")) return translated.toLocaleUpperCase("pt-BR");
    if (word[0] === word[0].toLocaleUpperCase("es")) return translated[0].toLocaleUpperCase("pt-BR") + translated.slice(1);
    return translated;
  });
}

export function translateExerciseName(value: string, id?: string): string {
  if (id && PT_EXERCISE_NAMES[id]) return PT_EXERCISE_NAMES[id];
  return translateExerciseText(value.replace(/[-_]/g, " "));
}

function translateExerciseList(values: string[] | undefined): string[] {
  return (values || []).map(translateExerciseText);
}

function translateEquipment(value: string): string {
  const labels: Record<string, string> = {
    resistance_band: "Elástico", dumbbell: "Halteres", barbell: "Barra", cable: "Polia",
    kettlebell: "Kettlebell", machine: "Máquina", bodyweight: "Peso corporal",
    pull_up_bar: "Barra fixa", bench: "Banco", medicine_ball: "Bola medicinal",
    stability_ball: "Bola de estabilidade", ez_bar: "Barra W", smith_machine: "Máquina Smith",
    suspension: "Fita de suspensão", foam_roller: "Rolo de liberação miofascial",
    "": "Sem equipamento",
  };
  return labels[value] || translateExerciseText(value.replace(/_/g, " "));
}

function translateMuscle(value: string): string {
  const labels: Record<string, string> = {
    chest: "Peitoral", pectorals: "Peitorais", back: "Costas", lats: "Grande dorsal",
    shoulders: "Ombros", deltoids: "Deltoides", biceps: "Bíceps", triceps: "Tríceps",
    forearms: "Antebraços", abs: "Abdômen", abdominals: "Abdominais", obliques: "Oblíquos",
    quadriceps: "Quadríceps", hamstrings: "Posterior da coxa", glutes: "Glúteos",
    calves: "Panturrilhas", traps: "Trapézio", trapezius: "Trapézio",
    lower_back: "Lombar", erector_spinae: "Eretores da coluna", hip_flexors: "Flexores do quadril",
    adductors: "Adutores", abductors: "Abdutores", neck: "Pescoço",
  };
  return labels[value] || translateExerciseText(value.replace(/_/g, " "));
}

function translateCategory(value: string): string {
  const labels: Record<string, string> = { strength: "Força", stretching: "Alongamento", cardio: "Cardio", olympic: "Levantamento olímpico", plyometrics: "Pliometria", beginner: "Iniciante", intermediate: "Intermediário", advanced: "Avançado" };
  return labels[value] || translateExerciseText(value);
}

const DATA_URL = "https://exercise-dataset.com/exercises.json";
const IMAGE_BASE = "https://raw.githubusercontent.com/RepDB/exercise-dataset/main/";

function imageUrl(path?: string) {
  return path ? new URL(path.replace(/^\//, ""), IMAGE_BASE).toString() : undefined;
}

function toCatalogItem(item: RepDbExercise): ExerciseCatalogItem {
  const flat = item.images?.flat;
  return {
    id: item.id,
    name: translateExerciseName(item.name_es || item.name_en || item.id, item.id),
    nameEnglish: item.name_en || item.id,
    nameSpanish: item.name_es || item.name_en || item.id,
    description: translateExerciseText(item.description_es || item.description_en || ""),
    instructions: translateExerciseList(item.instructions_es?.length ? item.instructions_es : item.instructions_en),
    tips: translateExerciseList(item.tips_es?.length ? item.tips_es : item.tips_en),
    category: translateCategory(item.category || "other"),
    difficulty: translateCategory(item.difficulty || "beginner"),
    equipment: item.equipment ? translateEquipment(item.equipment) : "Sem equipamento",
    bodyPart: item.body_part ? translateMuscle(item.body_part) : "",
    primaryMuscles: (item.primary_muscles || []).map(translateMuscle),
    secondaryMuscles: (item.secondary_muscles || []).map(translateMuscle),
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
  );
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
