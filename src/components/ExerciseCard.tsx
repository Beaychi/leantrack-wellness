import { useId, useState } from "react";
import { ChevronDown, Play, Shield } from "lucide-react";
import { exerciseIcon } from "@/components/exercise-icons";
import { Button } from "@/components/ui/button";
import type { Exercise } from "@/lib/exercises";
import { cn } from "@/lib/utils";

/** One line per exercise: what it is, how long, Start. Tap for the rest. */
export const ExerciseCard = ({ exercise, onStart }: { exercise: Exercise; onStart: (exercise: Exercise) => void }) => {
  const [open, setOpen] = useState(false);
  const [noImage, setNoImage] = useState(false);
  const detailsId = useId();
  const Icon = exerciseIcon(exercise.id);

  return (
    <div>
      <div className="flex items-center gap-3 p-3">
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={detailsId} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-accent/10 text-accent">
            {noImage ? <Icon className="h-6 w-6" /> : <img src={exercise.imageUrl} alt="" loading="lazy" onError={() => setNoImage(true)} className="h-full w-full object-cover" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold leading-snug">{exercise.name}</span>
            <span className="block text-xs text-muted-foreground">{[exercise.duration, exercise.reps].filter(Boolean).join(" · ")}</span>
          </span>
          <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
        <Button size="sm" onClick={() => onStart(exercise)} aria-label={`Start ${exercise.name}`}><Play /> Start</Button>
      </div>
      {open && (
        <div id={detailsId} className="space-y-3 px-3 pb-4 pl-[5.25rem] text-sm">
          <p>{exercise.description}</p>
          <p className="text-muted-foreground">Good for: {exercise.benefits.join(", ").toLowerCase()}.</p>
          <p className="flex gap-2 text-muted-foreground"><Shield className="mt-0.5 h-4 w-4 shrink-0" /> {exercise.safetyNotes}</p>
        </div>
      )}
    </div>
  );
};
