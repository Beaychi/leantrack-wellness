import { ChevronRight, MapPin } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { exerciseIcon } from "@/components/exercise-icons";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { getStoredData } from "@/lib/storage";
import { formatDistance } from "@/lib/workout-metrics";

const FIRST = 3;

export const RecentWorkouts = () => {
  const [all, setAll] = useState(false);
  const logs = useStored(() => [...(getStoredData()?.exerciseLogs ?? [])].sort((a, b) => b.completedAt.localeCompare(a.completedAt)));
  if (logs.length === 0) return null;

  return (
    <Section
      title="Your workouts"
      action={logs.length > FIRST && <Button variant="ghost" size="sm" className="text-primary" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${logs.length}`}</Button>}
    >
      <Card className="divide-y">
        {logs.slice(0, all ? 100 : FIRST).map((log) => {
          const Icon = exerciseIcon(log.exerciseId);
          return (
            <Link key={log.completedAt} to={`/workout/${encodeURIComponent(log.completedAt)}`} className="flex items-center gap-3 p-3 transition-colors hover:bg-muted/50">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Icon className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{log.exerciseName}</span>
                <span className="block text-xs text-muted-foreground">
                  {new Date(log.completedAt).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })} · {log.durationMinutes} min
                  {log.avgHeart ? ` · ${log.avgHeart} bpm` : ""}
                </span>
              </span>
              {log.distanceM ? <span className="flex items-center gap-1 text-sm font-semibold tabular-nums"><MapPin className="h-3.5 w-3.5 text-accent" /> {formatDistance(log.distanceM)}</span> : null}
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          );
        })}
      </Card>
    </Section>
  );
};
