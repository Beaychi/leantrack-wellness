import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useStored } from "@/hooks/use-stored";
import { dateKey, lastDays, parseKey, todayKey } from "@/lib/date";
import { getStoredData } from "@/lib/storage";

const DAYS = 14;

/** What was done on each of the last two weeks' days. */
const getHistory = () => {
  const data = getStoredData();
  if (!data) return [];
  return lastDays(DAYS)
    .reverse()
    .map((key) => {
      const workouts = data.exerciseLogs.filter((l) => dateKey(new Date(l.completedAt)) === key);
      return {
        key,
        meals: data.completedMeals[key]?.length ?? 0,
        water: data.waterLogs[key] ?? 0,
        minutes: workouts.reduce((sum, l) => sum + l.durationMinutes, 0),
        cheats: data.cheatLogs.filter((c) => dateKey(new Date(c.timestamp)) === key).length,
      };
    });
};

export function DailyHistoryDialog() {
  const days = useStored(getHistory);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" className="w-full text-muted-foreground"><History /> Past days</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Last {DAYS} days</DialogTitle>
          <DialogDescription>Meals eaten, glasses of water and minutes of exercise.</DialogDescription>
        </DialogHeader>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <th scope="col" className="py-2 text-left font-medium">Day</th>
              <th scope="col" className="font-medium">Meals</th>
              <th scope="col" className="font-medium">Water</th>
              <th scope="col" className="font-medium">Min</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {days.map((d) => (
              <tr key={d.key} className="text-center tabular-nums">
                <th scope="row" className="py-2.5 text-left font-medium">
                  {d.key === todayKey() ? "Today" : parseKey(d.key).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}
                  {d.cheats > 0 && <span className="ml-2 text-xs font-normal text-destructive">cheated</span>}
                </th>
                {[d.meals, d.water, d.minutes].map((v, i) => <td key={i} className={v ? "font-semibold" : "text-muted-foreground"}>{v || "–"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </DialogContent>
    </Dialog>
  );
}
