import { useState } from "react";
import { toast } from "sonner";
import { TrendChart } from "@/components/TrendChart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStored } from "@/hooks/use-stored";
import { todayKey } from "@/lib/date";
import { getStoredData, saveStoredData, type BodyMeasurements, type MeasurementLog } from "@/lib/storage";
import { cn } from "@/lib/utils";

type Part = keyof BodyMeasurements;
type Unit = MeasurementLog["unit"];

const PARTS: Record<Part, string> = { waist: "Waist", hips: "Hips", thighs: "Thighs", arms: "Arms", chest: "Chest" };
const NONE: BodyMeasurements = { waist: [], hips: [], thighs: [], arms: [], chest: [] };

const getMeasurements = (): BodyMeasurements => ({ ...NONE, ...getStoredData()?.bodyMeasurements });

const convert = (log: MeasurementLog, to: Unit) => (log.unit === to ? log.value : to === "cm" ? log.value * 2.54 : log.value / 2.54);

export default function MeasurementsTracker() {
  const measurements = useStored(getMeasurements);
  const [part, setPart] = useState<Part>("waist");
  const [unit, setUnit] = useState<Unit>(measurements.waist.at(-1)?.unit ?? "cm");
  const [value, setValue] = useState("");
  const points = measurements[part].map((log) => ({ date: log.date, value: convert(log, unit) }));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const number = Number(value);
    const cm = unit === "cm" ? number : number * 2.54;
    if (!(cm >= 10 && cm <= 250)) {
      toast.error("That measurement doesn't look right. Check the number and the unit.");
      return;
    }
    const logs = measurements[part].filter((l) => l.date !== todayKey());
    saveStoredData({ bodyMeasurements: { ...measurements, [part]: [...logs, { value: number, date: todayKey(), unit }] } });
    setValue("");
    toast.success(`${PARTS[part]} saved`);
  };

  return (
    <Card className="space-y-4 p-4">
      <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Body part">
        {(Object.keys(PARTS) as Part[]).map((p) => {
          const logs = measurements[p];
          const latest = logs.at(-1);
          const change = logs.length > 1 ? convert(latest, unit) - convert(logs[0], unit) : null;
          return (
            <button
              key={p}
              aria-pressed={p === part}
              onClick={() => setPart(p)}
              className={cn("rounded-xl border px-1 py-2 text-center transition-colors", p === part ? "border-primary bg-primary/5" : "hover:bg-muted")}
            >
              <span className="block text-xs text-muted-foreground">{PARTS[p]}</span>
              <span className="block font-bold tabular-nums">{latest ? convert(latest, unit).toFixed(1) : "–"}</span>
              <span className="block h-4 text-xs tabular-nums text-muted-foreground">{change ? `${change > 0 ? "+" : ""}${change.toFixed(1)}` : ""}</span>
            </button>
          );
        })}
      </div>
      {points.length > 1 && <TrendChart points={points} unit={unit} name={PARTS[part]} />}
      <form onSubmit={save} className="flex gap-2">
        <Label htmlFor="measurement" className="sr-only">{PARTS[part]}</Label>
        <Input id="measurement" type="number" inputMode="decimal" step="0.1" placeholder={`${PARTS[part]} today`} value={value} onChange={(e) => setValue(e.target.value)} className="min-w-0 flex-1" />
        <Select value={unit} onValueChange={(v: Unit) => setUnit(v)}>
          <SelectTrigger className="w-20" aria-label="Unit"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="cm">cm</SelectItem>
            <SelectItem value="in">in</SelectItem>
          </SelectContent>
        </Select>
        <Button type="submit">Save</Button>
      </form>
    </Card>
  );
}
