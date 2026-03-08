import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity } from "lucide-react";
import { getWeightLogs } from "@/lib/storage";

interface BMICalculatorProps {
  heightValue: string;
  heightUnit: "cm" | "ft";
}

const getBMICategory = (bmi: number) => {
  if (bmi < 18.5) return { label: "Underweight", color: "text-blue-500", bg: "bg-blue-500", position: (bmi / 40) * 100 };
  if (bmi < 25) return { label: "Normal", color: "text-emerald-500", bg: "bg-emerald-500", position: (bmi / 40) * 100 };
  if (bmi < 30) return { label: "Overweight", color: "text-amber-500", bg: "bg-amber-500", position: (bmi / 40) * 100 };
  return { label: "Obese", color: "text-red-500", bg: "bg-red-500", position: Math.min((bmi / 40) * 100, 100) };
};

export default function BMICalculator({ heightValue, heightUnit }: BMICalculatorProps) {
  const bmiData = useMemo(() => {
    const weightLogs = getWeightLogs();
    if (!heightValue || weightLogs.length === 0) return null;

    const latestWeight = weightLogs[weightLogs.length - 1];
    const weightKg = latestWeight.unit === "lbs" ? latestWeight.weight * 0.453592 : latestWeight.weight;
    const heightCm = heightUnit === "ft" ? parseFloat(heightValue) * 30.48 : parseFloat(heightValue);

    if (!heightCm || heightCm <= 0) return null;

    const heightM = heightCm / 100;
    const bmi = weightKg / (heightM * heightM);

    return {
      bmi: Math.round(bmi * 10) / 10,
      weight: latestWeight.weight,
      weightUnit: latestWeight.unit,
      category: getBMICategory(bmi),
    };
  }, [heightValue, heightUnit]);

  if (!bmiData) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-5 w-5 text-primary" />
            BMI Calculator
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            Add your height in profile and log your weight to see your BMI.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="h-5 w-5 text-primary" />
          BMI Calculator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className={`text-4xl font-bold ${bmiData.category.color}`}>
            {bmiData.bmi}
          </div>
          <div className={`text-sm font-medium ${bmiData.category.color}`}>
            {bmiData.category.label}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Based on {bmiData.weight} {bmiData.weightUnit}
          </p>
        </div>

        {/* BMI Scale Bar */}
        <div className="space-y-1">
          <div className="relative h-3 rounded-full overflow-hidden flex">
            <div className="flex-1 bg-blue-400" />
            <div className="flex-1 bg-emerald-400" />
            <div className="flex-1 bg-amber-400" />
            <div className="flex-1 bg-red-400" />
          </div>
          {/* Marker */}
          <div className="relative h-2">
            <div
              className="absolute -top-3 w-3 h-3 rounded-full border-2 border-foreground bg-background shadow"
              style={{ left: `calc(${Math.min(bmiData.category.position, 98)}% - 6px)` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
            <span>Underweight</span>
            <span>Normal</span>
            <span>Overweight</span>
            <span>Obese</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
