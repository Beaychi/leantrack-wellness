import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { parseKey } from "@/lib/date";

interface TrendChartProps {
  points: { date: string; value: number }[];
  unit: string;
  name: string;
  goal?: number | null;
}

const short = (key: string) => parseKey(key).toLocaleDateString([], { day: "numeric", month: "short" });

/** One measurement over time, with an optional goal line. */
export const TrendChart = ({ points, unit, name, goal }: TrendChartProps) => {
  const values = [...points.map((p) => p.value), ...(goal ? [goal] : [])];
  const pad = Math.max(1, (Math.max(...values) - Math.min(...values)) * 0.15);
  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="date" tickFormatter={short} tickLine={false} axisLine={false} minTickGap={28} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
          <YAxis
            domain={[Math.floor(Math.min(...values) - pad), Math.ceil(Math.max(...values) + pad)]}
            allowDecimals={false} tickLine={false} axisLine={false} width={48}
            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          />
          <Tooltip
            cursor={{ stroke: "hsl(var(--border))" }}
            contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 13 }}
            labelStyle={{ color: "hsl(var(--popover-foreground))" }}
            itemStyle={{ color: "hsl(var(--popover-foreground))" }}
            labelFormatter={short}
            formatter={(v: number) => [`${v.toFixed(1)} ${unit}`, name]}
          />
          {goal ? (
            <ReferenceLine
              y={goal} stroke="hsl(var(--success))" strokeDasharray="4 4"
              label={{ value: "Goal", position: "insideBottomRight", fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            />
          ) : null}
          <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} isAnimationActive={false}
            dot={{ r: 4, fill: "hsl(var(--primary))", stroke: "hsl(var(--card))", strokeWidth: 2 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
