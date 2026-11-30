export type ExerciseCatalogItem = {
  name: string;
  aliases: string[];
  instructions: string;
  searchTerms: string[];
};

export const EXERCISE_CATALOG: ExerciseCatalogItem[] = [
  { name: "Remada com elástico", aliases: ["remada elastico", "remada com faixa", "band row"], instructions: "Prenda a faixa com segurança, mantenha o tronco estável e puxe os cotovelos para trás. Volte devagar.", searchTerms: ["band row", "resistance band row"] },
  { name: "Rosca bíceps", aliases: ["rosca direta", "biceps curl", "curl"], instructions: "Mantenha os cotovelos próximos ao tronco e faça o movimento sem balançar o corpo.", searchTerms: ["biceps curl", "dumbbell curl"] },
  { name: "Desenvolvimento de ombros", aliases: ["desenvolvimento", "shoulder press", "overhead press"], instructions: "Mantenha o abdômen firme e movimente os braços de forma controlada, sem forçar a amplitude.", searchTerms: ["shoulder press", "overhead press"] },
  { name: "Pull-apart com elástico", aliases: ["pull apart", "band pull apart", "abertura com elastico"], instructions: "Segure a faixa à frente do peito e afaste as mãos até aproximá-las da linha dos ombros. Retorne devagar.", searchTerms: ["band pull apart", "pull apart"] },
  { name: "Agachamento livre", aliases: ["agachamento", "bodyweight squat", "squat"], instructions: "Afaste os pés em posição confortável, leve o quadril para trás e desça apenas até onde mantém o controle.", searchTerms: ["squat", "bodyweight squat"] },
  { name: "Agachamento sumô", aliases: ["sumo squat"], instructions: "Use uma base um pouco mais aberta, mantenha os joelhos alinhados com os pés e desça com controle.", searchTerms: ["sumo squat"] },
  { name: "Afundo", aliases: ["passada", "lunge"], instructions: "Dê um passo confortável à frente e flexione os joelhos sem perder o equilíbrio. Alterne os lados.", searchTerms: ["lunge"] },
  { name: "Ponte de glúteos", aliases: ["elevacao pelvica", "glute bridge", "hip bridge"], instructions: "Deitado, apoie os pés no chão e eleve o quadril sem arquear excessivamente a lombar.", searchTerms: ["glute bridge"] },
  { name: "Elevação de panturrilha", aliases: ["panturrilha", "calf raise"], instructions: "Eleve os calcanhares de forma controlada e retorne lentamente.", searchTerms: ["calf raise"] },
  { name: "Flexão de braços", aliases: ["flexao", "flexoes", "flexoes de bracos", "push up", "push-up", "pushups"], instructions: "Mantenha o corpo alinhado e adapte o apoio dos joelhos ou das mãos à sua capacidade.", searchTerms: ["push up", "push-up", "pushup", "press up", "flexion de bracos"] },
  { name: "Supino com halteres", aliases: ["supino", "dumbbell bench press"], instructions: "Deite com apoio estável, mantenha os punhos alinhados e movimente os halteres sem pressa.", searchTerms: ["dumbbell bench press", "bench press"] },
  { name: "Remada unilateral", aliases: ["one arm row", "single arm row"], instructions: "Apoie uma mão em superfície estável e puxe o peso em direção ao quadril, sem girar o tronco.", searchTerms: ["one arm dumbbell row"] },
  { name: "Puxada alta", aliases: ["pulldown", "lat pulldown"], instructions: "Puxe a barra em direção à parte superior do peito, mantendo o tronco estável.", searchTerms: ["lat pulldown"] },
  { name: "Prancha", aliases: ["plank"], instructions: "Apoie antebraços e pés, mantenha o corpo alinhado e respire normalmente. Encerre se perder a postura.", searchTerms: ["plank"] },
  { name: "Abdominal curto", aliases: ["crunch", "abdominal"], instructions: "Eleve levemente os ombros, mantendo o pescoço relaxado e o movimento controlado.", searchTerms: ["crunch"] },
  { name: "Bird dog", aliases: ["passaro cao"], instructions: "Em quatro apoios, estenda braço e perna opostos sem girar o quadril. Alterne os lados.", searchTerms: ["bird dog"] },
  { name: "Superman", aliases: ["extensao lombar no chao"], instructions: "Deitado de barriga para baixo, eleve braços e pernas apenas um pouco, sem forçar a lombar.", searchTerms: ["superman exercise"] },
  { name: "Elevação lateral", aliases: ["lateral raise"], instructions: "Eleve os braços para os lados até uma altura confortável, mantendo os ombros relaxados.", searchTerms: ["lateral raise"] },
  { name: "Tríceps testa", aliases: ["skull crusher", "triceps extension"], instructions: "Mantenha os braços estáveis e flexione os cotovelos de forma controlada.", searchTerms: ["lying triceps extension"] },
  { name: "Tríceps coice", aliases: ["triceps kickback"], instructions: "Incline o tronco com apoio estável e estenda o cotovelo sem movimentar o ombro.", searchTerms: ["triceps kickback"] },
  { name: "Rosca martelo", aliases: ["hammer curl"], instructions: "Mantenha as palmas voltadas uma para a outra e flexione os cotovelos sem balançar o tronco.", searchTerms: ["hammer curl"] },
  { name: "Face pull", aliases: ["puxada para o rosto"], instructions: "Puxe a faixa ou corda em direção ao rosto, mantendo os cotovelos elevados sem desconforto.", searchTerms: ["face pull"] },
  { name: "Good morning", aliases: ["bom dia"], instructions: "Com joelhos levemente flexionados, leve o quadril para trás e mantenha a coluna neutra.", searchTerms: ["good morning exercise"] },
  { name: "Levantamento terra romeno", aliases: ["stiff", "romanian deadlift", "rdl"], instructions: "Leve o quadril para trás com os pesos próximos às pernas e pare antes de perder a postura neutra.", searchTerms: ["romanian deadlift"] },
  { name: "Cadeira extensora", aliases: ["leg extension"], instructions: "Ajuste o equipamento e estenda os joelhos de forma suave, sem dar impulso.", searchTerms: ["leg extension"] },
  { name: "Mesa flexora", aliases: ["leg curl", "hamstring curl"], instructions: "Flexione os joelhos de forma controlada e retorne sem deixar o peso despencar.", searchTerms: ["lying leg curl"] },
  { name: "Abdução de quadril", aliases: ["hip abduction"], instructions: "Afaste a perna lateralmente mantendo o tronco estável e retorne devagar.", searchTerms: ["hip abduction"] },
  { name: "Addução de quadril", aliases: ["hip adduction"], instructions: "Aproxime as pernas de forma controlada, sem usar impulso.", searchTerms: ["hip adduction"] },
  { name: "Caminhada", aliases: ["walking"], instructions: "Caminhe em ritmo confortável, em local seguro, e ajuste a duração conforme sua disposição.", searchTerms: ["walking"] },
  { name: "Corrida leve", aliases: ["jogging", "running"], instructions: "Mantenha um ritmo confortável e escolha uma superfície adequada. Reduza o ritmo se necessário.", searchTerms: ["jogging"] },
  { name: "Polichinelo", aliases: ["jumping jack"], instructions: "Abra e feche braços e pernas em ritmo confortável. Você também pode fazer a versão sem saltos.", searchTerms: ["jumping jack"] },
  { name: "Mobilidade de ombros", aliases: ["shoulder mobility"], instructions: "Faça círculos pequenos e lentos com os ombros, sem forçar a amplitude.", searchTerms: ["shoulder mobility"] },
  { name: "Alongamento de peitoral", aliases: ["chest stretch"], instructions: "Apoie o antebraço em uma superfície e gire suavemente o tronco até sentir alongamento leve.", searchTerms: ["chest stretch"] },
  { name: "Alongamento posterior da coxa", aliases: ["hamstring stretch"], instructions: "Estenda uma perna e incline o tronco levemente, mantendo a coluna confortável. Não force.", searchTerms: ["hamstring stretch"] },
  { name: "Gato-vaca", aliases: ["cat cow"], instructions: "Em quatro apoios, alterne suavemente entre arredondar e estender a coluna acompanhando a respiração.", searchTerms: ["cat cow"] },
  { name: "Dead bug", aliases: ["inseto morto"], instructions: "Deitado, mova braço e perna opostos mantendo o tronco estável e a lombar confortável.", searchTerms: ["dead bug exercise"] },
  { name: "Step-up", aliases: ["subida no banco"], instructions: "Use um degrau baixo e firme, suba e desça com controle, alternando as pernas.", searchTerms: ["step up exercise"] },
  { name: "Elevação frontal", aliases: ["front raise"], instructions: "Eleve os braços à frente até uma altura confortável, sem balançar o corpo.", searchTerms: ["front raise"] },
  { name: "Remada baixa", aliases: ["seated cable row"], instructions: "Puxe em direção ao abdômen mantendo o peito aberto e os ombros longe das orelhas.", searchTerms: ["seated cable row"] },
  { name: "Supino inclinado", aliases: ["incline bench press"], instructions: "Use banco inclinado estável e faça o movimento com amplitude confortável e controlada.", searchTerms: ["incline bench press"] },
  { name: "Flexão inclinada", aliases: ["incline push up", "flexao inclinada opcional", "flexoes inclinadas", "incline pushup"], instructions: "Apoie as mãos em uma superfície firme e elevada e mantenha o corpo alinhado ao flexionar os braços.", searchTerms: ["incline push up", "incline pushup", "inclined push up", "push up incline"] },
  { name: "Chest press com elástico", aliases: ["chest press elastico", "supino com elastico", "pressao de peito com faixa", "band chest press", "resistance band chest press"], instructions: "Passe a faixa por trás das costas ou use um ponto de ancoragem firme. Empurre as mãos à frente com controle e retorne devagar.", searchTerms: ["band chest press", "resistance band chest press", "chest press band", "elastic chest press", "standing band chest press", "supino com faixa elastica"] },
  { name: "Tríceps com elástico", aliases: ["triceps elastico", "extensao de triceps com faixa", "band triceps extension", "triceps pushdown with band"], instructions: "Prenda a faixa em um ponto estável acima da altura dos ombros. Mantenha os cotovelos próximos ao corpo e estenda os braços sem balançar.", searchTerms: ["band triceps pushdown", "band triceps extension", "resistance band triceps extension", "triceps pushdown", "tricep pushdown", "triceps with band", "triceps com faixa elastica"] },
];

export function normalizeExerciseName(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function searchExerciseCatalog(query: string, publicMedia: PublicExerciseMedia[] = []) {
  const remoteItems: ExerciseCatalogItem[] = publicMedia.map((item) => ({
    name: item.name,
    aliases: [],
    instructions: item.description ?? "",
    searchTerms: [item.name],
  }));
  const catalog = [...EXERCISE_CATALOG, ...remoteItems.filter((remote) =>
    !EXERCISE_CATALOG.some((local) => normalizeExerciseName(local.name) === normalizeExerciseName(remote.name))
  )];
  const normalized = normalizeExerciseName(query);
  if (!normalized) return catalog.slice(0, 12);
  return catalog.filter((item) => {
    const terms = [item.name, ...item.aliases];
    return terms.some((term) => normalizeExerciseName(term).includes(normalized) || normalized.includes(normalizeExerciseName(term)));
  }).slice(0, 8);
}

export type PublicExerciseMedia = { name: string; imageUrl: string; description?: string };

export async function fetchPublicExerciseMedia(): Promise<PublicExerciseMedia[]> {
  type ApiImage = { image?: string; image_url?: string };
  type ApiTranslation = { language?: number; name?: string; description?: string };
  type ApiExercise = { name?: string; description?: string; translations?: ApiTranslation[]; images?: ApiImage[] };
  type ApiPage = { next?: string | null; results?: ApiExercise[] };
  let nextUrl: string | null = "https://wger.de/api/v2/exerciseinfo/?limit=100&language=2";
  const collected: PublicExerciseMedia[] = [];
  let pages = 0;
  const seen = new Set<string>();

  while (nextUrl && pages < 12) {
    const response: Response = await fetch(nextUrl, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("exercise_library_unavailable");
    const payload: ApiPage = await response.json();
    for (const item of payload.results ?? []) {
      const translation = item.translations?.find((entry) => entry.language === 2) ?? item.translations?.[0];
      const name = item.name || translation?.name;
      const description = item.description || translation?.description;
      const image = item.images?.find((entry) => entry.image || entry.image_url);
      const imageUrl = image?.image || image?.image_url;
      if (name && imageUrl && !seen.has(imageUrl)) {
        seen.add(imageUrl);
        collected.push({
        name,
        imageUrl,
        description: description?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
        });
      }
    }
    nextUrl = payload.next ?? null;
    pages += 1;
  }

  return collected;
}
