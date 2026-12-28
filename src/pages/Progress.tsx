import { useEffect } from "react";
import { Award, Check, Droplets, Dumbbell, Flame, TrendingUp, Trophy, Utensils, type LucideIcon } from "lucide-react";
import { ActivityChart } from "@/components/ActivityChart";
import BMICalculator from "@/components/BMICalculator";
import { DailyHistoryDialog } from "@/components/DailyHistoryDialog";
import MeasurementsTracker from "@/components/MeasurementsTracker";
import WeightTracker from "@/components/WeightTracker";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { celebrate } from "@/lib/celebrate";
import { lastDays, parseKey } from "@/lib/date";
import { getActiveMinutes, getDefaultData, getStoredData, getStreak } from "@/lib/storage";
import { cn } from "@/lib/utils";

const MILESTONES: { days: number; title: string; icon: LucideIcon }[] = [
  { days: 7, title: "First week", icon: Award },
  { days: 14, title: "Two weeks strong", icon: Flame },
  { days: 21, title: "Habit formed", icon: TrendingUp },
  { days: 30, title: "One month", icon: Trophy },
];

const CELEBRATED_KEY = "celebratedMilestones";

const getCelebrated = (): number[] => {
  try {
    const list = JSON.parse(localStorage.getItem(CELEBRATED_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const Tile = ({ icon: Icon, value, label, color }: { icon: LucideIcon; value: string | number; label: string; color: string }) => (
  <Card className="p-4">
    <Icon className={cn("h-5 w-5", color)} />
    <div className="mt-2 text-2xl font-bold tabular-nums">{value}</div>
    <div className="text-xs text-muted-foreground">{label}</div>
  </Card>
);

export default function Progress() {
  const data = useStored(getStoredData) ?? getDefaultData();
  const streak = getStreak(data);
  const week = lastDays(7);
  const meals = week.reduce((sum, key) => sum + (data.completedMeals[key]?.length ?? 0), 0);
  const water = week.reduce((sum, key) => sum + (data.waterLogs[key] ?? 0), 0);
  const minutes = week.reduce((sum, key) => sum + getActiveMinutes(key), 0);

  useEffect(() => {
    const celebrated = getCelebrated();
    const reached = MILESTONES.filter((m) => streak >= m.days && !celebrated.includes(m.days)).at(-1);
    if (!reached) return;
    localStorage.setItem(CELEBRATED_KEY, JSON.stringify([...celebrated, ...MILESTONES.filter((m) => m.days <= reached.days).map((m) => m.days)]));
    celebrate(`${reached.title}!`, `Congratulations, you've kept going for ${reached.days} days.`);
  }, [streak]);

  return (
    <>
      <PageHeader
        tone="success"
        title="Progress"
        subtitle={`This cycle started ${parseKey(data.startDate).toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" })}`}
      />
      <PageBody>
        <Section title="Last 7 days">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile icon={Flame} value={streak} label="Day streak" color="text-secondary" />
            <Tile icon={Utensils} value={meals} label="Planned meals eaten" color="text-secondary" />
            <Tile icon={Dumbbell} value={`${minutes} min`} label="Exercise" color="text-success" />
            <Tile icon={Droplets} value={(water / 7).toFixed(1)} label="Glasses of water a day" color="text-accent" />
          </div>
        </Section>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <Section title="Exercise"><ActivityChart /></Section>
            <Section title="Milestones">
              <Card className="grid grid-cols-4 gap-1 p-4">
                {MILESTONES.map(({ days, title, icon: Icon }) => {
                  const reached = streak >= days;
                  return (
                    <div key={days} className="flex flex-col items-center gap-1.5 text-center">
                      <span className={cn("relative grid h-12 w-12 place-items-center rounded-full", reached ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground")}>
                        <Icon className="h-5 w-5" />
                        {reached && (
                          <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border-2 border-card bg-foreground text-background">
                            <Check className="h-3 w-3" strokeWidth={4} aria-label="Reached" />
                          </span>
                        )}
                      </span>
                      <span className="text-xs font-semibold leading-tight">{title}</span>
                      <span className="text-xs text-muted-foreground">{days} days</span>
                    </div>
                  );
                })}
              </Card>
            </Section>
          </div>
          <div className="space-y-6">
            <Section title="Weight"><WeightTracker /></Section>
            <Section title="BMI"><BMICalculator /></Section>
          </div>
        </div>

        <Section title="Body measurements"><MeasurementsTracker /></Section>
        <DailyHistoryDialog />
      </PageBody>
    </>
  );
}
