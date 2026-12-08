import type { ExerciseCatalogItem } from "@/data/exercise-library";

const IMAGE_BASE = "https://raw.githubusercontent.com/RepDB/exercise-dataset/main/images/flat/";

export function ExerciseCatalogDemo({ exercise }: { exercise: Pick<ExerciseCatalogItem, "name" | "imageStart" | "imagePeak" | "imageMain"> & { id?: string } }) {
  const candidates = [
    exercise.imageStart,
    exercise.imagePeak,
    exercise.imageMain,
    ...(exercise.id ? [IMAGE_BASE + exercise.id + "-start.webp", IMAGE_BASE + exercise.id + "-peak.webp", IMAGE_BASE + exercise.id + "-main.webp"] : []),
  ].filter((value, index, all): value is string => Boolean(value) && all.indexOf(value) === index);

  if (!candidates.length) return <div className="mt-3 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">Demonstração indisponível para este exercício.</div>;

  return <div className="mt-3 grid grid-cols-2 gap-2">
    {candidates.slice(0, 2).map((src, index) => <figure key={src} className="overflow-hidden rounded-lg border border-border bg-white">
      <img
        src={src}
        alt={exercise.name + " — demonstração"}
        loading="lazy"
        data-fallback-index={candidates.indexOf(src)}
        className="aspect-square w-full object-contain"
        onError={(event) => {
          const image = event.currentTarget;
          const nextIndex = Number(image.dataset["fallbackIndex"] || "0") + 1;
          image.dataset["fallbackIndex"] = String(nextIndex);
          const next = candidates[nextIndex];
          if (next) image.src = next;
          else image.style.display = "none";
        }}
      />
      <figcaption className="border-t border-violet-100 px-2 py-1.5 text-center text-[10px] font-semibold tracking-wider text-violet-700">{index === 0 ? "DEMONSTRAÇÃO" : "MOVIMENTO"}</figcaption>
    </figure>)}
  </div>;
}
