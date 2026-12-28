import { useState } from "react";
import { ChevronRight, Timer } from "lucide-react";
import { Link } from "react-router-dom";
import { ProgressRing } from "@/components/ProgressRing";
import { StartFastSheet } from "@/components/live/StartFastSheet";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useNow } from "@/hooks/use-now";
import { useStored } from "@/hooks/use-stored";
import { getFastingPhase, getFastingState, getProtocolName } from "@/lib/fasting";
import { formatHours, formatTimeOfDay } from "@/lib/workout-metrics";

export const FastingCard = () => {
  const [starting, setStarting] = useState(false);
  const state = useStored(getFastingState);
  const fast = state.currentSession;
  const now = useNow(!!fast, 10_000);

  if (fast) {
    const start = new Date(fast.startTime).getTime();
    const end = new Date(fast.endTime).getTime();
    const progress = (now - start) / (end - start);
    return (
      <Link to="/live" className="block rounded-lg">
        <Card className="flex items-center gap-4 p-4 transition-colors hover:bg-muted/50">
          <ProgressRing value={progress} stroke={12} className="h-16 w-16">
            <span className="text-sm font-bold">{Math.floor(Math.min(1, progress) * 100)}%</span>
          </ProgressRing>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{formatHours((end - now) / 1000)} left</div>
            <div className="text-sm text-muted-foreground">
              {getProtocolName(fast.protocolId)} · {getFastingPhase((now - start) / 3_600_000).name}
            </div>
            <div className="text-xs text-muted-foreground">Ends at {formatTimeOfDay(end)}</div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Card>
      </Link>
    );
  }

  return (
    <>
      <Card className="flex items-center gap-4 p-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Timer className="h-6 w-6" /></span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">Not fasting</div>
          <div className="text-sm text-muted-foreground">
            {state.completedSessions.length > 0
              ? `${Math.round(state.totalFastingHours)} h in total, longest ${Math.round(state.longestFast)} h`
              : "Try 16:8 to begin"}
          </div>
        </div>
        <Button onClick={() => setStarting(true)}>Start fast</Button>
      </Card>
      <StartFastSheet open={starting} onOpenChange={setStarting} />
    </>
  );
};
