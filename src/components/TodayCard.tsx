import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { ProgressRing } from "@/components/ProgressRing";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStored } from "@/hooks/use-stored";
import { getCalorieGoal, getTodayNutrition } from "@/lib/nutrition";
import { getActiveMinutes, getWaterIntakeToday, saveStoredData, type CalorieGoal } from "@/lib/storage";
import { MOVEMENT_GOAL_MINUTES, WATER_GOAL_GLASSES } from "@/lib/goals";

const Ring = ({ label, value, goal, unit, color }: { label: string; value: number; goal: number; unit: string; color: string }) => (
  <div className="flex flex-col items-center gap-2">
    <ProgressRing value={goal ? value / goal : 0} color={color} className="h-[5.5rem] w-[5.5rem] sm:h-28 sm:w-28">
      <div className="text-xl font-bold tabular-nums sm:text-2xl">{value}</div>
    </ProgressRing>
    <div className="text-center">
      <div className="text-sm font-semibold">{label}</div>
      <div className="text-xs text-muted-foreground">of {goal} {unit}</div>
    </div>
  </div>
);

const MacroBar = ({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) => (
  <div>
    <div className="mb-1 flex items-baseline justify-between text-xs">
      <span className="font-medium">{label}</span>
      <span className="tabular-nums text-muted-foreground"><span className="font-semibold text-foreground">{value}</span>/{goal} g</span>
    </div>
    <div className="h-2 overflow-hidden rounded-full bg-muted">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${goal ? Math.min(100, (value / goal) * 100) : 0}%` }} />
    </div>
  </div>
);

const FIELDS: { key: keyof CalorieGoal; label: string; min: number; max: number }[] = [
  { key: "dailyCalories", label: "Calories (kcal)", min: 1000, max: 5000 },
  { key: "protein", label: "Protein (g)", min: 0, max: 500 },
  { key: "carbs", label: "Carbs (g)", min: 0, max: 800 },
  { key: "fats", label: "Fats (g)", min: 0, max: 400 },
];

export const TargetsDialog = () => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<keyof CalorieGoal, string>>();

  const change = (next: boolean) => {
    if (next) {
      const goal = getCalorieGoal();
      setDraft({ dailyCalories: `${goal.dailyCalories}`, protein: `${goal.protein}`, carbs: `${goal.carbs}`, fats: `${goal.fats}` });
    }
    setOpen(next);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = FIELDS.find(({ key, min, max }) => draft[key] === "" || !(Number(draft[key]) >= min && Number(draft[key]) <= max));
    if (bad) {
      toast.error(`${bad.label} should be between ${bad.min} and ${bad.max}`);
      return;
    }
    saveStoredData({
      calorieGoal: { dailyCalories: Number(draft.dailyCalories), protein: Number(draft.protein), carbs: Number(draft.carbs), fats: Number(draft.fats) },
    });
    setOpen(false);
    toast.success("Daily targets saved");
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground"><SlidersHorizontal /> Targets</Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Daily targets</DialogTitle>
          <DialogDescription>What you're aiming for each day.</DialogDescription>
        </DialogHeader>
        {draft && (
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {FIELDS.map(({ key, label }) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`target-${key}`}>{label}</Label>
                  <Input id={`target-${key}`} type="number" inputMode="numeric" value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
                </div>
              ))}
            </div>
            <Button type="submit" className="w-full">Save targets</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

/** The day at a glance: food, water, movement, then the macros behind the food number. */
export const TodayCard = () => {
  const { food, goal, water, minutes } = useStored(() => ({
    food: getTodayNutrition(),
    goal: getCalorieGoal(),
    water: getWaterIntakeToday(),
    minutes: getActiveMinutes(),
  }));

  return (
    <Card className="p-4">
      <div className="grid grid-cols-3 gap-2">
        <Ring label="Calories" value={food.calories} goal={goal.dailyCalories} unit="kcal" color="text-secondary" />
        <Ring label="Water" value={water} goal={WATER_GOAL_GLASSES} unit="glasses" color="text-accent" />
        <Ring label="Movement" value={minutes} goal={MOVEMENT_GOAL_MINUTES} unit="min" color="text-success" />
      </div>
      <div className="mt-5 grid grid-cols-3 gap-4 border-t pt-4">
        <MacroBar label="Protein" value={food.protein} goal={goal.protein} color="bg-chart-1" />
        <MacroBar label="Carbs" value={food.carbs} goal={goal.carbs} color="bg-chart-2" />
        <MacroBar label="Fats" value={food.fats} goal={goal.fats} color="bg-chart-3" />
      </div>
    </Card>
  );
};
