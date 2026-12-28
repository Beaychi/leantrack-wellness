import { useId, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Lock, Moon, Sun, Sunrise, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";
import { FoodEntryDialog } from "@/components/FoodEntryDialog";
import { Button } from "@/components/ui/button";
import { useStored } from "@/hooks/use-stored";
import { todayKey } from "@/lib/date";
import { findBlocked } from "@/lib/local-plan";
import { getAllergyKeywords, type DynamicMeal } from "@/lib/meal-plan";
import { getStoredData, markMealComplete, unmarkMealComplete } from "@/lib/storage";
import { cn } from "@/lib/utils";

const ICONS = { breakfast: Sunrise, lunch: Sun, dinner: Moon };

interface DynamicMealCardProps {
  meal: DynamicMeal;
  /** Only today's meals can be ticked off; other days are for reading */
  isToday?: boolean;
  /** A day that hasn't come yet: shown, but can't be opened */
  locked?: boolean;
}

/** One line per meal. Tap the circle to tick it off, tap the name for the rest. */
export const DynamicMealCard = ({ meal, isToday = true, locked = false }: DynamicMealCardProps) => {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const data = useStored(getStoredData);
  const done = isToday && !!data?.completedMeals[todayKey()]?.includes(meal.id);
  const swap = isToday ? data?.alternativeMeals[todayKey()]?.find((m) => m.mealId === meal.id) : undefined;
  const allergens = findBlocked(meal, getAllergyKeywords());
  const Icon = ICONS[meal.type] ?? UtensilsCrossed;
  const n = meal.nutritionalInfo;

  if (locked) {
    return (
      <div className="flex items-center gap-3 p-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"><Icon className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{meal.name}</span>
          <span className="block text-xs text-muted-foreground"><span className="capitalize">{meal.type}</span> · {meal.time} · {n.calories} kcal</span>
        </span>
        <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Locked until its day" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 p-3">
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={detailsId} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", done ? "bg-success/10 text-success" : "bg-secondary/10 text-secondary")}>
            <Icon className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className={cn("block font-semibold leading-snug", done && "text-muted-foreground")}>{swap ? swap.foodName : meal.name}</span>
            <span className="block text-xs text-muted-foreground">
              <span className="capitalize">{meal.type}</span>
              {swap ? ` · instead of ${meal.name}` : ` · ${meal.time} · ${n.calories} kcal`}
            </span>
          </span>
          {allergens.length > 0 && !swap && <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" aria-label="Contains something you avoid" />}
          <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
        {isToday && (
          <button
            onClick={() => (done ? unmarkMealComplete(meal.id) : markMealComplete(meal.id))}
            aria-pressed={done}
            aria-label={done ? `Undo ${meal.name}` : `Mark ${meal.name} as eaten`}
            className={cn(
              "grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 transition-colors",
              done ? "border-success bg-success text-success-foreground" : "border-border text-transparent hover:border-success hover:text-success",
            )}
          >
            <Check className="h-5 w-5" strokeWidth={3} />
          </button>
        )}
      </div>

      {open && (
        <div id={detailsId} className="space-y-3 px-3 pb-4 pl-[4.25rem]">
          {allergens.length > 0 && (
            <p className="rounded-xl bg-destructive/10 p-2.5 text-xs text-destructive">
              May contain something you avoid: <strong>{allergens.join(", ")}</strong>.
            </p>
          )}
          {meal.description && <p className="text-sm text-muted-foreground">{meal.description}</p>}
          <p className="text-xs text-muted-foreground">
            Protein <strong className="text-foreground">{n.protein}</strong> · Carbs <strong className="text-foreground">{n.carbs}</strong> · Fats{" "}
            <strong className="text-foreground">{n.fats}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm"><Link to={`/recipe/${meal.id}`}>Recipe</Link></Button>
            {isToday && !done && <FoodEntryDialog mealId={meal.id} trigger={<Button variant="outline" size="sm">I ate something else</Button>} />}
          </div>
        </div>
      )}
    </div>
  );
};
