import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { meQuery, saveOnboardingProgress, finishOnboarding, type OnboardingData } from "@/services/profile";
import { t } from "@/i18n/pt-BR";

export const Route = createFileRoute("/_authenticated/assistente")({
  head: () => ({ meta: [{ title: t.pageMetadata.assistant.title }, { name: "description", content: t.pageMetadata.assistant.description }, { property: "og:title", content: t.pageMetadata.assistant.title }, { property: "og:description", content: t.pageMetadata.assistant.description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  pendingComponent: () => <AppShell><Skeleton className="h-80 rounded-2xl" /></AppShell>,
  component: AssistantPage,
});

const MODULE_KEYS = ["rotina", "semana", "anotacoes", "diario", "projetos", "estudos", "financeiro", "treinos", "casa", "revisao"] as const;
const DEFAULT_BLOCKS = [
  { title: "Começar o dia", start: "07:00", end: "08:00", category: "pessoal", weekdays: [1, 2, 3, 4, 5] },
  { title: "Foco principal", start: "09:00", end: "12:00", category: "trabalho", weekdays: [1, 2, 3, 4, 5] },
  { title: "Encerrar o dia", start: "21:00", end: "21:30", category: "pessoal", weekdays: [0, 1, 2, 3, 4, 5, 6] },
];
const DEFAULT_DATA: OnboardingData = {
  name: "", spaceName: "Meu espaço", goal: "Organizar minha rotina", style: "visual",
  dayStart: "06:00", weekStart: 1, wake: "07:00", sleep: "23:00",
  theme: "dark", accent: "azul", timeFormat: "24h",
  modules: Object.fromEntries(MODULE_KEYS.map((key) => [key, true])),
  notifications: { tarefas: true, rotina: true, financeiro: false, revisao: true },
  blocks: DEFAULT_BLOCKS,
};

function readSavedData(value: unknown): OnboardingData {
  if (!value || typeof value !== "object" || Array.isArray(value)) return DEFAULT_DATA;
  const saved = value as Partial<OnboardingData>;
  return {
    ...DEFAULT_DATA,
    ...saved,
    modules: { ...DEFAULT_DATA.modules, ...(saved.modules ?? {}) },
    notifications: { ...DEFAULT_DATA.notifications, ...(saved.notifications ?? {}) },
    blocks: Array.isArray(saved.blocks) ? saved.blocks : DEFAULT_BLOCKS,
  };
}

function AssistantPage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [data, setData] = useState<OnboardingData>(() => ({
    ...readSavedData(me.profile.onboarding_data),
    name: me.profile.display_name || me.profile.full_name.split(" ")[0] || "",
  }));
  const [step, setStep] = useState(() => Math.min(Math.max(me.profile.onboarding_step, 0), 4));
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const steps = t.assistant.steps;
  const progress = ((step + 1) / steps.length) * 100;

  function patch<K extends keyof OnboardingData>(key: K, value: OnboardingData[K]) {
    setData((current) => ({ ...current, [key]: value }));
  }

  async function nextStep() {
    if (step === 0 && (!data.name.trim() || !data.spaceName.trim())) {
      toast.error("Preencha seu nome e o nome do espaço para continuar.");
      return;
    }
    setSaving(true);
    try {
      await saveOnboardingProgress(step + 1, data);
      setStep((current) => Math.min(current + 1, 4));
    } catch {
      toast.error(t.assistant.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function previousStep() {
    const previous = Math.max(step - 1, 0);
    setSaving(true);
    try {
      await saveOnboardingProgress(previous, data);
      setStep(previous);
    } catch {
      toast.error(t.assistant.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function complete() {
    setFinishing(true);
    try {
      await finishOnboarding(data);
      await queryClient.invalidateQueries();
      toast.success("Seu espaço está pronto!");
      await navigate({ to: "/inicio", replace: true });
    } catch {
      toast.error(t.assistant.finishError);
    } finally {
      setFinishing(false);
    }
  }

  const selectedModules = useMemo(() => MODULE_KEYS.filter((key) => data.modules[key]), [data.modules]);

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl animate-rise">
        <div className="mb-6 flex items-center gap-2 text-sm font-medium text-primary-glow">
          <Sparkles className="size-4" /> {t.assistant.eyebrow}
        </div>
        <div className="surface-card p-5 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t.assistant.stepLabel} {step + 1} de {steps.length}</p>
              <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{t.assistant.title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{t.assistant.subtitle}</p>
            </div>
            <span className="hidden rounded-xl bg-primary-soft p-3 text-primary-glow sm:grid"><Sparkles className="size-6" /></span>
          </div>
          <div className="mt-6 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: progress + "%" }} />
          </div>
          <div className="mt-7 min-h-[300px]">
            {step === 0 && <section className="space-y-5">
              <h2 className="text-lg font-semibold">{steps[0]}</h2>
              <Field label={t.assistant.name} value={data.name} onChange={(value) => patch("name", value)} placeholder="Seu nome" />
              <Field label={t.assistant.spaceName} value={data.spaceName} onChange={(value) => patch("spaceName", value)} placeholder="Ex.: Meu espaço" />
              <Field label={t.assistant.goal} value={data.goal} onChange={(value) => patch("goal", value)} placeholder="Ex.: equilibrar estudos, rotina e projetos" />
            </section>}
            {step === 1 && <section className="space-y-5">
              <h2 className="text-lg font-semibold">{steps[1]}</h2>
              <ChoiceGroup label="Qual estilo combina mais com você?" value={data.style} options={[["visual", t.assistant.styles.visual], ["lista", t.assistant.styles.lista], ["flexivel", t.assistant.styles.flexivel]]} onChange={(value) => patch("style", value)} />
              <ChoiceGroup label="Tema do aplicativo" value={data.theme} options={[["dark", "Escuro"], ["light", "Claro"], ["auto", "Seguir o dispositivo"]]} onChange={(value) => patch("theme", value)} />
              <ChoiceGroup label="Cor de destaque" value={data.accent} options={[["azul", "Azul"], ["roxo", "Roxo"], ["verde", "Verde"], ["rosa", "Rosa"]]} onChange={(value) => patch("accent", value)} />
            </section>}
            {step === 2 && <section className="space-y-5">
              <h2 className="text-lg font-semibold">{steps[2]}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t.assistant.wake} type="time" value={data.wake} onChange={(value) => patch("wake", value)} />
                <Field label={t.assistant.sleep} type="time" value={data.sleep} onChange={(value) => patch("sleep", value)} />
                <Field label={t.assistant.dayStart} type="time" value={data.dayStart} onChange={(value) => patch("dayStart", value)} />
                <label className="block space-y-2 text-sm"><span className="font-medium">{t.assistant.weekStart}</span><select className={controlClass} value={data.weekStart} onChange={(event) => patch("weekStart", Number(event.target.value))}><option value={0}>Domingo</option><option value={1}>Segunda-feira</option></select></label>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <p className="text-sm font-medium">Blocos iniciais sugeridos</p>
                <p className="mt-1 text-xs text-muted-foreground">Você poderá editar ou excluir esses horários depois.</p>
                <div className="mt-3 space-y-2">
                  {data.blocks.map((block, index) => <div key={block.title} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 text-xs"><span>{block.title}</span><input aria-label={"Início " + block.title} type="time" className={controlClass + " w-28"} value={block.start} onChange={(event) => patch("blocks", data.blocks.map((item, i) => i === index ? { ...item, start: event.target.value } : item))} /><input aria-label={"Fim " + block.title} type="time" className={controlClass + " w-28"} value={block.end} onChange={(event) => patch("blocks", data.blocks.map((item, i) => i === index ? { ...item, end: event.target.value } : item))} /></div>)}
                </div>
              </div>
            </section>}
            {step === 3 && <section className="space-y-5">
              <h2 className="text-lg font-semibold">{steps[3]}</h2>
              <p className="text-sm text-muted-foreground">Ative apenas o que deseja encontrar no seu espaço. Você pode alterar isso depois.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {MODULE_KEYS.map((key) => <label key={key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-sm transition hover:bg-muted/40"><input type="checkbox" className="size-4 accent-primary" checked={Boolean(data.modules[key])} onChange={(event) => patch("modules", { ...data.modules, [key]: event.target.checked })} />{t.assistant.modules[key]}</label>)}
              </div>
              <div className="border-t border-border pt-5">
                <h3 className="font-semibold">Lembretes</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {Object.entries({ tarefas: "Tarefas", rotina: "Rotina", financeiro: "Financeiro", revisao: "Revisão semanal" }).map(([key, label]) => <label key={key} className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={Boolean(data.notifications[key])} onChange={(event) => patch("notifications", { ...data.notifications, [key]: event.target.checked })} />{label}</label>)}
                </div>
              </div>
            </section>}
            {step === 4 && <section className="space-y-5">
              <div className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary-glow"><Check className="size-7" /></div>
              <h2 className="text-xl font-semibold">Tudo certo, {data.name || "vamos começar"}?</h2>
              <p className="text-sm text-muted-foreground">{t.assistant.finishHint}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Summary label="Seu espaço" value={data.spaceName} />
                <Summary label="Objetivo" value={data.goal} />
                <Summary label="Horário" value={data.wake + " – " + data.sleep} />
                <Summary label="Estilo" value={data.style === "visual" ? t.assistant.styles.visual : data.style === "lista" ? t.assistant.styles.lista : t.assistant.styles.flexivel} />
              </div>
              <div className="rounded-xl border border-border p-4">
                <p className="text-sm font-semibold">{t.assistant.summaryModules} ({selectedModules.length})</p>
                <p className="mt-2 text-sm text-muted-foreground">{selectedModules.map((key) => t.assistant.modules[key]).join(" · ") || "Nenhum módulo selecionado"}</p>
              </div>
              <div className="rounded-xl border border-border p-4">
                <p className="text-sm font-semibold">{t.assistant.summaryBlocks}</p>
                <p className="mt-2 text-sm text-muted-foreground">{data.blocks.map((block) => block.title + " (" + block.start + "–" + block.end + ")").join(" · ") || "Nenhum bloco inicial"}</p>
              </div>
            </section>}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <Button variant="ghost" onClick={previousStep} disabled={step === 0 || saving || finishing}><ArrowLeft className="mr-2 size-4" /> Voltar</Button>
            {step < 4 ? <Button onClick={nextStep} disabled={saving || finishing}>{saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}Continuar <ArrowRight className="ml-2 size-4" /></Button> : <Button onClick={complete} disabled={finishing || saving}>{finishing ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />} {t.assistant.finish}</Button>}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

const controlClass = "h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return <label className="block space-y-2 text-sm"><span className="font-medium">{label}</span><input className={controlClass} type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} maxLength={120} /></label>;
}

function ChoiceGroup({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (value: string) => void }) {
  return <fieldset className="space-y-2"><legend className="text-sm font-medium">{label}</legend><div className="grid gap-2 sm:grid-cols-3">{options.map(([option, title]) => <button key={option} type="button" onClick={() => onChange(option)} className={"rounded-xl border p-3 text-left text-sm transition " + (value === option ? "border-primary bg-primary-soft text-foreground" : "border-border hover:bg-muted/40")}>{title}</button>)}</div></fieldset>;
}

function Summary({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-border p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-medium">{value || "Não definido"}</p></div>;
}
