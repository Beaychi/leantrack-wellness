import { useState } from "react";
import { Check, Flame, Loader2, Settings, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";
import { CheatLogDialog } from "@/components/CheatLogDialog";
import { DailyHistoryDialog } from "@/components/DailyHistoryDialog";
import { DynamicMealCard } from "@/components/DynamicMealCard";
import { HomePrompt } from "@/components/HomePrompt";
import { TargetsDialog, TodayCard } from "@/components/TodayCard";
import { WaterTracker } from "@/components/WaterTracker";
import { exerciseIcon } from "@/components/exercise-icons";
import { FastingCard } from "@/components/fasting/FastingCard";
import { FastingHistoryDialog } from "@/components/fasting/FastingHistoryDialog";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { StartWorkoutSheet } from "@/components/live/StartWorkoutSheet";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { shiftKey, todayKey } from "@/lib/date";
import { exercises, type Exercise } from "@/lib/exercises";
import { getMealPlan } from "@/lib/meal-plan";
import { usePlanJob } from "@/lib/plan-job";
import { getProfile } from "@/lib/profile";
import { getCurrentDayNumber, getDefaultData, getStoredData, getStreak } from "@/lib/storage";
import { cn } from "@/lib/utils";

const greeting = (hour: number) =>
  hour < 5 ? "Rest well" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 21 ? "Good evening" : "Wind down";

const QUICK_START: { id: string; label: string }[] = [
  { id: "walking", label: "Walk" },
  { id: "jogging", label: "Jog" },
  { id: "skipping", label: "Skip" },
  { id: "desk-stretch", label: "Stretch" },
];

/** The 7-day cycle: finished days are ticked, today is ringed. */
const CycleStrip = ({ dayNumber, done }: { dayNumber: number; done: (day: number) => boolean }) => (
  <ol className="grid grid-cols-7 gap-1.5" aria-label={`Day ${dayNumber} of 7`}>
    {Array.from({ length: 7 }, (_, i) => i + 1).map((day) => (
      <li key={day} aria-current={day === dayNumber ? "date" : undefined} className="flex flex-col items-center gap-1 text-xs font-medium">
        <span
          className={cn(
            "grid h-9 w-9 place-items-center rounded-full text-sm font-bold",
            done(day) ? "bg-white text-primary" : day === dayNumber ? "border-2 border-white" : "bg-white/15",
          )}
        >
          {done(day) ? <Check className="h-4 w-4" strokeWidth={3} aria-label={`Day ${day} finished`} /> : day}
        </span>
      </li>
    ))}
  </ol>
);

export default function Home() {
  const [starting, setStarting] = useState<Exercise | null>(null);
  const data = useStored(getStoredData) ?? getDefaultData();
  const plan = useStored(getMealPlan);
  const { fullName } = useStored(getProfile);
  const makingPlan = usePlanJob((s) => !!s.job);

  const dayNumber = getCurrentDayNumber(data.startDate);
  const streak = getStreak(data);
  const mealsOn = (day: number) => plan?.plan.find((d) => d.day === day)?.meals ?? [];
  const meals = mealsOn(dayNumber);
  const doneToday = data.completedMeals[todayKey()] ?? [];

  const isFinished = (day: number) => {
    const planned = mealsOn(day);
    const eaten = data.completedMeals[shiftKey(todayKey(), day - dayNumber)] ?? [];
    return day <= dayNumber && planned.length > 0 && planned.every((m) => eaten.includes(m.id));
  };

  const name = fullName.trim().split(" ")[0];

  return (
    <>
      <PageHeader
        title={`${greeting(new Date().getHours())}${name ? `, ${name}` : ""}`}
        subtitle={new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}
        action={
          <>
            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold" title="Day streak">
              <Flame className="h-4 w-4" />
              {streak}
              <span className="sr-only"> day streak</span>
            </span>
            <Link to="/settings" aria-label="Settings" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 hover:bg-white/25 md:hidden">
              <Settings className="h-5 w-5" />
            </Link>
          </>
        }
      >
        <CycleStrip dayNumber={dayNumber} done={isFinished} />
      </PageHeader>

      <PageBody>
        <HomePrompt />
        <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-6">
            <Section title="Today" action={<TargetsDialog />}>
              <TodayCard />
            </Section>

            <Section
              title="Meals"
              description={meals.length > 0 ? `${meals.filter((m) => doneToday.includes(m.id)).length} of ${meals.length} eaten` : undefined}
              action={plan && <Button asChild variant="ghost" size="sm" className="text-primary"><Link to="/meals">All days</Link></Button>}
            >
              {meals.length > 0 ? (
                <Card className="divide-y">{meals.map((meal) => <DynamicMealCard key={meal.id} meal={meal} />)}</Card>
              ) : makingPlan ? (
                <Card className="flex items-center gap-4 border-dashed p-4" role="status">
                  <Loader2 className="h-8 w-8 shrink-0 animate-spin text-secondary" />
                  <p className="flex-1 text-sm text-muted-foreground">Making your meal plan. We'll tell you when it's ready.</p>
                </Card>
              ) : (
                <Card className="flex items-center gap-4 border-dashed p-4">
                  <UtensilsCrossed className="h-8 w-8 shrink-0 text-secondary" />
                  <p className="flex-1 text-sm text-muted-foreground">No meal plan yet. It takes a minute to make one.</p>
                  <Button asChild><Link to="/meals">Make a plan</Link></Button>
                </Card>
              )}
            </Section>
          </div>

          <div className="space-y-6">
            <Section title="Start moving" action={<Button asChild variant="ghost" size="sm" className="text-primary"><Link to="/exercises">All exercises</Link></Button>}>
              <div className="grid grid-cols-4 gap-2">
                {QUICK_START.map(({ id, label }) => {
                  const Icon = exerciseIcon(id);
                  return (
                    <button
                      key={id}
                      onClick={() => setStarting(exercises.find((e) => e.id === id) ?? null)}
                      className="flex flex-col items-center gap-2 rounded-lg border bg-card py-3.5 text-sm font-medium shadow-sm transition-colors hover:bg-muted"
                    >
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-success/10 text-success"><Icon className="h-5 w-5" /></span>
                      {label}
                    </button>
                  );
                })}
              </div>
            </Section>

            <Section title="Water"><WaterTracker /></Section>
            <Section title="Fasting" action={<FastingHistoryDialog />}><FastingCard /></Section>

            <div className="flex gap-2">
              <DailyHistoryDialog />
              <CheatLogDialog />
            </div>
          </div>
        </div>
      </PageBody>
      <StartWorkoutSheet exercise={starting} onClose={() => setStarting(null)} />
    </>
  );
}
