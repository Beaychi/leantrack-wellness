import { useState } from "react";
import { Target } from "lucide-react";
import { toast } from "sonner";
import { TrendChart } from "@/components/TrendChart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStored } from "@/hooks/use-stored";
import { shiftKey, todayKey } from "@/lib/date";
import { getGoalWeight, getWeightLogs, logWeight, setGoalWeight } from "@/lib/storage";
import { convertWeight, goalProgress, isRealisticWeight, type WeightUnit } from "@/lib/weight";

const CHART_DAYS = 90;

const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}`;

export default function WeightTracker() {
  const logs = useStored(getWeightLogs);
  const savedGoal = useStored(getGoalWeight);
  const [unit, setUnit] = useState<WeightUnit>(logs.at(-1)?.unit ?? savedGoal.unit);
  const [weight, setWeight] = useState("");
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState("");

  const points = logs.map((l) => ({ date: l.date, value: convertWeight(l.weight, l.unit, unit) }));
  const latest = points.at(-1);
  const first = points[0];
  const goal = savedGoal.weight ? convertWeight(savedGoal.weight, savedGoal.unit, unit) : null;
  const recent = points.filter((p) => p.date >= shiftKey(todayKey(), -CHART_DAYS));
  const progress = latest && goal ? goalProgress(first.value, latest.value, goal) : null;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(weight);
    if (!isRealisticWeight(value, unit)) {
      toast.error("That weight doesn't look right. Check the number and the unit.");
      return;
    }
    logWeight(value, unit);
    setWeight("");
    toast.success(`${value} ${unit} saved for today`);
  };

  const saveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(goalInput);
    if (!isRealisticWeight(value, unit)) {
      toast.error("That goal doesn't look right. Check the number and the unit.");
      return;
    }
    setGoalWeight(value, unit);
    setGoalOpen(false);
    toast.success("Goal weight saved");
  };

  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-3xl font-bold tabular-nums">{latest ? `${latest.value.toFixed(1)} ${unit}` : "No weight yet"}</div>
          <div className="text-sm text-muted-foreground">
            {latest && points.length > 1 ? `${signed(latest.value - first.value)} ${unit} since you started` : "Log today's weight to begin"}
          </div>
        </div>
        <Dialog open={goalOpen} onOpenChange={(o) => { setGoalOpen(o); setGoalInput(goal ? goal.toFixed(1) : ""); }}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm"><Target /> {goal ? `Goal ${goal.toFixed(1)} ${unit}` : "Set a goal"}</Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Goal weight</DialogTitle>
              <DialogDescription>What would you like to weigh?</DialogDescription>
            </DialogHeader>
            <form onSubmit={saveGoal} className="space-y-3">
              <Label htmlFor="goal-weight">Goal ({unit})</Label>
              <Input id="goal-weight" type="number" inputMode="decimal" step="0.1" value={goalInput} onChange={(e) => setGoalInput(e.target.value)} />
              <Button type="submit" className="w-full">Save goal</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {progress && (
        <div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-success" style={{ width: `${progress.percent}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {progress.reached ? "You've reached your goal!" : `${progress.percent}% of the way, ${Math.abs(latest.value - goal).toFixed(1)} ${unit} to go`}
          </p>
        </div>
      )}

      {recent.length > 1 && <TrendChart points={recent} unit={unit} name="Weight" goal={goal} />}

      <form onSubmit={save} className="flex gap-2 border-t pt-4">
        <Label htmlFor="weight" className="sr-only">Today's weight</Label>
        <Input id="weight" type="number" inputMode="decimal" step="0.1" placeholder="Today's weight" value={weight} onChange={(e) => setWeight(e.target.value)} className="min-w-0 flex-1" />
        <Select value={unit} onValueChange={(v: WeightUnit) => setUnit(v)}>
          <SelectTrigger className="w-20" aria-label="Unit"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="kg">kg</SelectItem>
            <SelectItem value="lbs">lbs</SelectItem>
          </SelectContent>
        </Select>
        <Button type="submit">Save</Button>
      </form>
    </Card>
  );
}
