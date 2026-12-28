import { useState } from "react";
import { BookOpen, Droplets, Loader2, RefreshCw, Search, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { DynamicMealCard } from "@/components/DynamicMealCard";
import { FoodJournal } from "@/components/FoodJournal";
import { MealPlanQuestionnaire, getPlanAnswers, type PlanAnswers } from "@/components/MealPlanQuestionnaire";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStored } from "@/hooks/use-stored";
import { parseKey, shiftKey, todayKey } from "@/lib/date";
import { getMealPlan, type MealPlanData } from "@/lib/meal-plan";
import { cancelPlanJob, makeBuiltInPlan, startPlanJob, usePlanJob } from "@/lib/plan-job";
import { getRegistration } from "@/lib/registration";
import { getCurrentDayNumber, getDefaultData, getStoredData } from "@/lib/storage";
import { cn } from "@/lib/utils";

const DAYS = [1, 2, 3, 4, 5, 6, 7];

const DayPicker = ({ value, today, onChange }: { value: number; today: number; onChange: (day: number) => void }) => (
  <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Day of the plan">
    {DAYS.map((day) => (
      <button
        key={day}
        aria-pressed={day === value}
        aria-label={`Day ${day}${day === today ? ", today" : ""}`}
        onClick={() => onChange(day)}
        className={cn(
          "flex h-14 flex-col items-center justify-center rounded-xl border text-xs font-medium transition-colors",
          day === value ? "border-secondary bg-secondary text-secondary-foreground" : "bg-card hover:bg-muted",
          day > today && day !== value && "border-dashed text-muted-foreground",
        )}
      >
        <span>{day === today ? "Today" : "Day"}</span>
        <span className="text-base font-bold leading-tight">{day}</span>
      </button>
    ))}
  </div>
);

const PlanView = ({ plan, onRemake }: { plan: MealPlanData; onRemake?: () => void }) => {
  const data = useStored(getStoredData) ?? getDefaultData();
  const today = getCurrentDayNumber(data.startDate);
  const [picked, setPicked] = useState<number | null>(null);
  const [search, setSearch] = useState<string | null>(null);
  const selected = picked ?? today;
  const locked = selected > today;
  const opensOn = parseKey(shiftKey(todayKey(), selected - today)).toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  const day = plan.plan.find((d) => d.day === selected);

  const term = search?.trim().toLowerCase();
  const found = term
    ? plan.plan
        .flatMap((d) => d.meals.map((meal) => ({ day: d.day, meal })))
        .filter(({ meal }) => [meal.name, meal.description, ...meal.ingredients].join(" ").toLowerCase().includes(term))
    : null;

  return (
    <div className="space-y-5">
      <DayPicker value={selected} today={today} onChange={setPicked} />
      <Section
        title={found ? "Search results" : selected === today ? "Today's meals" : `Day ${selected}`}
        description={!found && locked ? `Have a look ahead. These meals open on ${opensOn}.` : undefined}
        action={
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" aria-label="Search meals" aria-pressed={search !== null} onClick={() => setSearch(search === null ? "" : null)}><Search /></Button>
            {onRemake && <Button variant="ghost" size="sm" onClick={onRemake}><RefreshCw /> New plan</Button>}
          </div>
        }
      >
        {search !== null && <Input autoFocus aria-label="Search meals and ingredients" placeholder="Search meals and ingredients" value={search} onChange={(e) => setSearch(e.target.value)} />}
        {found ? (
          found.length > 0 ? (
            <Card className="divide-y">
              {found.map(({ day: d, meal }) => <DynamicMealCard key={`${d}-${meal.id}`} meal={meal} isToday={d === today} locked={d > today} />)}
            </Card>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No meals match "{search}".</p>
          )
        ) : (
          <Card className="divide-y">
            {day?.meals.map((meal) => <DynamicMealCard key={`${selected}-${meal.id}`} meal={meal} isToday={selected === today} locked={locked} />)}
          </Card>
        )}
      </Section>
      {!found && day && (day.waterIntake || day.notes) && (
        <div className="flex gap-3 rounded-lg bg-muted p-4 text-sm">
          <Droplets className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <p className="text-muted-foreground"><strong className="text-foreground">Water: {day.waterIntake}.</strong> {day.notes}</p>
        </div>
      )}
    </div>
  );
};

const MakingPlan = ({ hasPlan }: { hasPlan: boolean }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-3 rounded-lg bg-muted p-4">
      <Loader2 className="h-6 w-6 shrink-0 animate-spin text-secondary" />
      <div className="min-w-0 flex-1" role="status">
        <div className="font-semibold">Making your plan…</div>
        <div className="text-sm text-muted-foreground">
          This can take a minute. You can leave this page, and we'll tell you when it's ready.{hasPlan && " Until then you keep the plan below."}
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={cancelPlanJob}>Cancel</Button>
    </div>
    {!hasPlan && [1, 2, 3].map((i) => (
      <div key={i} className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-xl" />
        <div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /></div>
      </div>
    ))}
  </div>
);

export default function Meals() {
  const plan = useStored(getMealPlan);
  const making = usePlanJob((s) => !!s.job);
  const [asking, setAsking] = useState(false);
  const country = getRegistration()?.country;

  const askForPlan = ({ preferences, mealTypes }: PlanAnswers) => {
    setAsking(false);
    startPlanJob(preferences, mealTypes);
  };
  const takeReadyMade = () => {
    const { preferences, mealTypes } = getPlanAnswers();
    makeBuiltInPlan(preferences, mealTypes);
  };

  const subtitle = !plan ? "Plan your week, log what you eat" : plan.source === "builtin" ? "Built-in Nigerian plan" : `Personalised ${plan.country} plan`;

  return (
    <>
      <PageHeader tone="secondary" title="Meals" subtitle={subtitle} />
      <PageBody>
        <Tabs defaultValue="plan">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="plan">Plan</TabsTrigger>
            <TabsTrigger value="journal">Food journal</TabsTrigger>
          </TabsList>
          <TabsContent value="plan" className="mt-5">
            {making && <div className={cn(plan && "mb-5")}><MakingPlan hasPlan={!!plan} /></div>}
            {plan ? (
              <PlanView key={plan.generatedAt} plan={plan} onRemake={making ? undefined : () => setAsking(true)} />
            ) : !making && (
              <Card className="space-y-4 p-6 text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-secondary/10 text-secondary"><Sparkles className="h-8 w-8" /></span>
                <div>
                  <h2 className="text-xl font-bold">Make your 7-day plan</h2>
                  <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                    A few quick questions, then a week of meals that respects your allergies.
                  </p>
                </div>
                <div className="mx-auto flex max-w-xs flex-col gap-2">
                  <Button size="lg" onClick={() => setAsking(true)}><Sparkles /> Make my plan</Button>
                  <Button variant="ghost" onClick={takeReadyMade}><BookOpen /> Use the ready-made Nigerian plan</Button>
                </div>
                {!country && (
                  <p className="text-xs text-muted-foreground">
                    Want food from another country? <Link to="/profile" className="font-medium text-primary underline-offset-4 hover:underline">Set yours in Profile</Link> first.
                  </p>
                )}
              </Card>
            )}
          </TabsContent>
          <TabsContent value="journal" className="mt-5">
            <FoodJournal />
          </TabsContent>
        </Tabs>
      </PageBody>
      <MealPlanQuestionnaire open={asking} onOpenChange={setAsking} onSubmit={askForPlan} />
    </>
  );
}
