import { LogoMark } from "@/components/brand/Logo";
import { t } from "@/i18n/pt-BR";

export function PageLoader() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-muted-foreground">
        <LogoMark animated className="size-12" />
        <span className="text-xs">{t.common.loading}</span>
      </div>
    </div>
  );
}
