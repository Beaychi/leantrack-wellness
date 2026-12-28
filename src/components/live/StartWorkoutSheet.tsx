import { useState } from "react";
import { Infinity as InfinityIcon, Minus, Play, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { WatchStatus } from "@/components/WatchDialog";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { Exercise } from "@/lib/exercises";
import { MIN_SAVED_SECONDS, finishWorkout, startWorkout } from "@/lib/live-engine";
import { watchSupported } from "@/lib/watch";
import { tracksDistance } from "@/lib/workout-metrics";
import { getElapsed, useTimerStore } from "@/store/timerStore";

const MAX_MINUTES = 180;

const StartForm = ({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) => {
  const navigate = useNavigate();
  const running = useTimerStore((s) => s.timer);
  const [minutes, setMinutes] = useState(exercise.durationMinutes);
  const [open, setOpen] = useState(false);
  const step = minutes >= 10 ? 5 : 1;
  const withDistance = tracksDistance(exercise.id);
  const presets = withDistance ? [10, 20, 30, 45, 60] : exercise.durationMinutes >= 10 ? [5, 10, 15, 20, 30] : [1, 2, 3, 5, 10];

  const change = (value: number) => {
    setOpen(false);
    setMinutes(Math.max(1, Math.min(MAX_MINUTES, value)));
  };

  const start = () => {
    if (running) finishWorkout();
    startWorkout(exercise, open ? 0 : minutes);
    onClose();
    navigate("/live");
  };

  return (
    <div className="space-y-5 pt-4">
      <div className="flex items-center justify-center gap-6">
        <Button variant="outline" size="icon" className="h-12 w-12 rounded-full" aria-label="Less time" onClick={() => change(minutes - (minutes <= 10 ? 1 : 5))}>
          <Minus />
        </Button>
        <div className="w-28 text-center" aria-live="polite">
          <div className="text-5xl font-extrabold tabular-nums">
            {open ? <InfinityIcon className="mx-auto h-12 w-12" aria-label="No limit" /> : minutes}
          </div>
          <div className="text-sm text-muted-foreground">{open ? "no limit" : minutes === 1 ? "minute" : "minutes"}</div>
        </div>
        <Button variant="outline" size="icon" className="h-12 w-12 rounded-full" aria-label="More time" onClick={() => change(minutes + step)}>
          <Plus />
        </Button>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {presets.map((m) => (
          <button
            key={m}
            onClick={() => change(m)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              !open && minutes === m ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {m} min
          </button>
        ))}
        {withDistance && (
          <button
            onClick={() => setOpen(true)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              open ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            No limit
          </button>
        )}
      </div>

      {running && (
        <p className="rounded-xl bg-muted p-3 text-sm">
          <strong>{running.name}</strong> is still running.{" "}
          {getElapsed(running) >= MIN_SAVED_SECONDS ? "Starting this will finish and save it." : "Starting this will replace it."}
        </p>
      )}

      {watchSupported() && <WatchStatus />}

      <Button size="lg" className="h-14 w-full text-base font-bold" onClick={start}>
        <Play /> Start {exercise.name}
      </Button>
    </div>
  );
};

export const StartWorkoutSheet = ({ exercise, onClose }: { exercise: Exercise | null; onClose: () => void }) => (
  <Sheet open={!!exercise} onOpenChange={(isOpen) => !isOpen && onClose()}>
    <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-3xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <SheetHeader>
        <SheetTitle>{exercise?.name}</SheetTitle>
        <SheetDescription>How long do you want to go?</SheetDescription>
      </SheetHeader>
      {exercise && <StartForm key={exercise.id} exercise={exercise} onClose={onClose} />}
    </SheetContent>
  </Sheet>
);
