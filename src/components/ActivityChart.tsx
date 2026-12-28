import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { lastDays, parseKey, todayKey } from "@/lib/date";
import { MOVEMENT_GOAL_MINUTES } from "@/lib/goals";
import { getActiveMinutes } from "@/lib/storage";

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 12,
  color: "hsl(var(--popover-foreground))",
  fontSize: 13,
};

/** Minutes of exercise on each of the last 7 days, against the daily goal. */
export const ActivityChart = () => {
  const days = useStored(() =>
    lastDays(7).map((key) => ({
      key,
      label: key === todayKey() ? "Today" : parseKey(key).toLocaleDateString([], { weekday: "short" }),
      full: parseKey(key).toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }),
      minutes: getActiveMinutes(key),
    })),
  );
  const total = days.reduce((sum, d) => sum + d.minutes, 0);
  const reached = days.filter((d) => d.minutes >= MOVEMENT_GOAL_MINUTES).length;
  const top = Math.max(MOVEMENT_GOAL_MINUTES, ...days.map((d) => d.minutes));

  return (
    <Card className="p-4">
      <p className="text-sm text-muted-foreground">
        <strong className="text-2xl font-bold text-foreground">{total}</strong> min in the last 7 days.
        {reached > 0 && ` You reached ${MOVEMENT_GOAL_MINUTES} min on ${reached} ${reached === 1 ? "day" : "days"}.`}
      </p>
      <div className="mt-3 h-44" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days} margin={{ top: 18, right: 0, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
            <YAxis hide domain={[0, Math.ceil((top * 1.1) / 10) * 10]} />
            <Tooltip
              cursor={{ fill: "hsl(var(--muted))", radius: 8 }}
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(_, payload) => payload?.[0]?.payload.full ?? ""}
              formatter={(value: number) => [`${value} min`, "Exercise"]}
              itemStyle={{ color: "hsl(var(--popover-foreground))" }}
            />
            <Bar dataKey="minutes" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
              <LabelList dataKey="minutes" position="top" formatter={(v: number) => (v > 0 ? v : "")} style={{ fontSize: 12, fontWeight: 600, fill: "hsl(var(--foreground))" }} />
            </Bar>
            <ReferenceLine
              y={MOVEMENT_GOAL_MINUTES} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4"
              label={{ value: `Goal ${MOVEMENT_GOAL_MINUTES}`, position: "insideTopLeft", dy: -16, fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Minutes of exercise per day</caption>
        <tbody>{days.map((d) => <tr key={d.key}><th scope="row">{d.full}</th><td>{d.minutes} minutes</td></tr>)}</tbody>
      </table>
    </Card>
  );
};
