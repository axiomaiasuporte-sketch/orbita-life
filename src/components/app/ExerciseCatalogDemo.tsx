import type { ExerciseCatalogItem } from "@/data/exercise-library";

export function ExerciseCatalogDemo({ exercise }: { exercise: Pick<ExerciseCatalogItem, "name" | "imageStart" | "imagePeak" | "imageMain"> }) {
  const images = exercise.imageStart || exercise.imagePeak
    ? [exercise.imageStart ? { src: exercise.imageStart, label: "INÍCIO" } : null, exercise.imagePeak ? { src: exercise.imagePeak, label: "MOVIMENTO" } : null].filter((item): item is { src: string; label: string } => item !== null)
    : exercise.imageMain
      ? [{ src: exercise.imageMain, label: "DEMONSTRAÇÃO" }]
      : [];
  if (!images.length) return <div className="mt-3 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">Este exercício não possui ilustração cadastrada na biblioteca.</div>;
  return <div className="mt-3 grid grid-cols-2 gap-2">
    {images.map((image) => <figure key={image.src} className="overflow-hidden rounded-lg border border-border bg-white">
      <img src={image.src} alt={exercise.name + " — " + image.label.toLowerCase()} loading="lazy" className="aspect-square w-full object-contain" onError={(event) => { event.currentTarget.style.display = "none"; }} />
      <figcaption className="border-t border-violet-100 px-2 py-1.5 text-center text-[10px] font-semibold tracking-wider text-violet-700">{image.label}</figcaption>
    </figure>)}
  </div>;
}
