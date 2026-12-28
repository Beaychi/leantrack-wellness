import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { celebrate } from "@/lib/celebrate";
import { todayKey } from "@/lib/date";
import { WATER_GOAL_GLASSES } from "@/lib/goals";
import { pushEvents } from "@/lib/push-events";
import { getWaterIntakeToday, logWaterIntake } from "@/lib/storage";
import { cn } from "@/lib/utils";

const CELEBRATED_KEY = "leantrack_water_celebrated";

export function WaterTracker() {
  const glasses = useStored(getWaterIntakeToday);
  const left = WATER_GOAL_GLASSES - glasses;

  const add = () => {
    logWaterIntake(glasses + 1);
    if (glasses + 1 >= WATER_GOAL_GLASSES && localStorage.getItem(CELEBRATED_KEY) !== todayKey()) {
      localStorage.setItem(CELEBRATED_KEY, todayKey());
      celebrate("Water goal reached!", "Great job staying hydrated today.");
      pushEvents.waterGoalReached();
    }
  };

  return (
    <Card className="flex items-center gap-3 p-4">
      <Button variant="outline" size="icon" className="h-11 w-11 shrink-0 rounded-full" aria-label="Remove a glass" onClick={() => logWaterIntake(glasses - 1)} disabled={glasses === 0}>
        <Minus />
      </Button>
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-baseline justify-between gap-2" aria-live="polite">
          <span className="font-semibold">{glasses} {glasses === 1 ? "glass" : "glasses"}</span>
          <span className="text-xs text-muted-foreground">{left > 0 ? `${left} to go` : "Goal reached"}</span>
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: WATER_GOAL_GLASSES }, (_, i) => (
            <span key={i} className={cn("h-2.5 flex-1 rounded-full transition-colors", i < glasses ? "bg-accent" : "bg-muted")} />
          ))}
        </div>
      </div>
      <Button size="icon" className="h-11 w-11 shrink-0 rounded-full" aria-label="Add a glass" onClick={add}>
        <Plus />
      </Button>
    </Card>
  );
}
