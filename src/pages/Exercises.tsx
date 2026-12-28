import { useState } from "react";
import { Activity, Clock, Home, Phone, TrendingUp, User, type LucideIcon } from "lucide-react";
import { ExerciseCard } from "@/components/ExerciseCard";
import { ExerciseStatsDialog } from "@/components/ExerciseStatsDialog";
import { RecentWorkouts } from "@/components/RecentWorkouts";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { StartWorkoutSheet } from "@/components/live/StartWorkoutSheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { exercises, exercisesToAvoid, officeMovementTips, type Exercise } from "@/lib/exercises";
import { MOVEMENT_GOAL_MINUTES } from "@/lib/goals";
import { getActiveMinutes } from "@/lib/storage";
import { cn } from "@/lib/utils";

const GROUPS: { id: Exercise["category"]; label: string }[] = [
  { id: "cardio", label: "Cardio" },
  { id: "strength", label: "Strength" },
  { id: "office", label: "At your desk" },
];

const TIP_ICONS: Record<string, LucideIcon> = { Clock, Phone, User, Activity, TrendingUp, Home };

export default function Exercises() {
  const [filter, setFilter] = useState<Exercise["category"] | "all">("all");
  const [starting, setStarting] = useState<Exercise | null>(null);
  const minutes = useStored(getActiveMinutes);
  const left = MOVEMENT_GOAL_MINUTES - minutes;

  return (
    <>
      <PageHeader tone="accent" title="Exercise" subtitle="Light workouts for lean legs and glutes" action={<ExerciseStatsDialog />}>
        <div className="flex items-center justify-between text-sm font-medium">
          <span>{minutes} of {MOVEMENT_GOAL_MINUTES} min today</span>
          <span>{left > 0 ? `${left} min to go` : "Goal reached"}</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/25" aria-hidden="true">
          <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (minutes / MOVEMENT_GOAL_MINUTES) * 100)}%` }} />
        </div>
      </PageHeader>

      <PageBody>
        <div className="flex gap-2 overflow-x-auto" role="group" aria-label="Show">
          {[{ id: "all" as const, label: "All" }, ...GROUPS].map(({ id, label }) => (
            <button
              key={id}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                filter === id ? "border-accent bg-accent text-accent-foreground" : "bg-card hover:bg-muted",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {GROUPS.filter((g) => filter === "all" || filter === g.id).map((group) => (
          <Section key={group.id} title={group.label}>
            <Card className="divide-y">
              {exercises.filter((e) => e.category === group.id).map((e) => <ExerciseCard key={e.id} exercise={e} onStart={setStarting} />)}
            </Card>
          </Section>
        ))}

        <RecentWorkouts />

        <Section title="Good to know">
          <Card className="px-4">
            <Accordion type="multiple">
              <AccordionItem value="office">
                <AccordionTrigger className="text-left font-semibold hover:no-underline">Ways to move at work</AccordionTrigger>
                <AccordionContent className="space-y-3">
                  {officeMovementTips.map((tip) => {
                    const Icon = TIP_ICONS[tip.icon] ?? Activity;
                    return (
                      <div key={tip.id} className="flex gap-3">
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        <p><strong>{tip.title}.</strong> <span className="text-muted-foreground">{tip.description}</span></p>
                      </div>
                    );
                  })}
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="avoid" className="border-0">
                <AccordionTrigger className="text-left font-semibold hover:no-underline">What to skip if you want to stay lean</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-2 text-muted-foreground">These build muscle size. Choose light, high-rep movements instead.</p>
                  <ul className="list-disc space-y-1 pl-5">{exercisesToAvoid.map((e) => <li key={e}>{e}</li>)}</ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </Card>
        </Section>
      </PageBody>
      <StartWorkoutSheet exercise={starting} onClose={() => setStarting(null)} />
    </>
  );
}
