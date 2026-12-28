import { BarChart3, Dumbbell } from "lucide-react";
import { exerciseIcon } from "@/components/exercise-icons";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useStored } from "@/hooks/use-stored";
import { getExerciseStats } from "@/lib/storage";

export const ExerciseStatsDialog = () => {
  const { totalExercises, totalMinutes, exerciseBreakdown } = useStored(getExerciseStats);

  return (
    <Dialog>
      <DialogTrigger aria-label="Your exercise totals" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25">
        <BarChart3 className="h-5 w-5" />
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Your exercise so far</DialogTitle>
          <DialogDescription>{totalExercises} {totalExercises === 1 ? "session" : "sessions"}, {totalMinutes} minutes in total</DialogDescription>
        </DialogHeader>
        {exerciseBreakdown.length > 0 ? (
          <div className="divide-y rounded-lg border">
            {[...exerciseBreakdown].sort((a, b) => b.totalMinutes - a.totalMinutes).map((e) => {
              const Icon = exerciseIcon(e.exerciseId);
              return (
                <div key={e.exerciseId} className="flex items-center gap-3 p-3">
                  <Icon className="h-5 w-5 shrink-0 text-accent" />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{e.exerciseName}</div>
                    <div className="text-xs text-muted-foreground">{e.count} {e.count === 1 ? "session" : "sessions"}</div>
                  </div>
                  <span className="font-semibold tabular-nums">{e.totalMinutes} min</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground">
            <Dumbbell className="mx-auto mb-3 h-10 w-10 opacity-60" />
            <p>Nothing yet. Start any exercise and it's counted here.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
