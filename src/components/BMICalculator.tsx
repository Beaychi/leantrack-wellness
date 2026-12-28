import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { bmiPosition, calculateBmi } from "@/lib/bmi";
import { formatHeight, getHeightCm, getProfile } from "@/lib/profile";
import { getWeightLogs } from "@/lib/storage";
import { convertWeight } from "@/lib/weight";

const BANDS = [
  { label: "Under", color: "bg-accent" },
  { label: "Normal", color: "bg-success" },
  { label: "Over", color: "bg-secondary" },
  { label: "Obese", color: "bg-destructive" },
];

export default function BMICalculator() {
  const profile = useStored(getProfile);
  const latest = useStored(getWeightLogs).at(-1);
  const height = getHeightCm(profile);

  if (!latest || !height) {
    return (
      <Card className="p-4 text-sm text-muted-foreground">
        {height ? "Log your weight above to see your BMI." : <>Add your height in <Link to="/profile" className="font-medium text-primary underline-offset-4 hover:underline">Profile</Link> to see your BMI.</>}
      </Card>
    );
  }

  const { bmi, band } = calculateBmi(convertWeight(latest.weight, latest.unit, "kg"), height);

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold tabular-nums">{bmi.toFixed(1)}</span>
        <span className="font-semibold">{["Underweight", "Normal", "Overweight", "Obese"][band]}</span>
        <span className="ml-auto text-xs text-muted-foreground">{formatHeight(profile)}, {latest.weight} {latest.unit}</span>
      </div>
      <div>
        <div className="relative">
          <div className="flex gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
            {BANDS.map((b) => <span key={b.label} className={`h-2.5 flex-1 ${b.color}`} />)}
          </div>
          <span
            className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-foreground bg-background"
            style={{ left: `${Math.max(3, Math.min(97, bmiPosition(bmi) * 100))}%` }}
            aria-hidden="true"
          />
        </div>
        <div className="mt-2.5 flex text-center text-xs text-muted-foreground">
          {BANDS.map((b, i) => <span key={b.label} className={i === band ? "flex-1 font-semibold text-foreground" : "flex-1"}>{b.label}</span>)}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">A rough guide only: BMI can't tell muscle from fat, and doesn't account for age.</p>
    </Card>
  );
}
