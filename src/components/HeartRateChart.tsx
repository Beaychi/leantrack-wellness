import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ZONES, zoneShares, type HeartSample } from "@/lib/heart-rate";
import { formatClock } from "@/lib/workout-metrics";

const TICK = { fontSize: 11, fill: "hsl(var(--muted-foreground))" };

/** Heart rate through the workout, and how much of it was in each zone. */
export const HeartRateChart = ({ samples }: { samples: HeartSample[] }) => {
  const points = samples.map(([seconds, bpm]) => ({ seconds, bpm }));
  const values = samples.map(([, bpm]) => bpm);
  const shares = zoneShares(samples);
  return (
    <div className="space-y-4">
      {points.length > 1 && (
        <div className="h-40" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="seconds" type="number" domain={["dataMin", "dataMax"]} tickFormatter={formatClock} tickLine={false} axisLine={false} minTickGap={40} tick={TICK} />
              <YAxis domain={[Math.floor((Math.min(...values) - 5) / 10) * 10, Math.ceil((Math.max(...values) + 5) / 10) * 10]} allowDecimals={false} tickLine={false} axisLine={false} width={48} tick={TICK} />
              <Tooltip
                cursor={{ stroke: "hsl(var(--border))" }}
                contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 13 }}
                labelStyle={{ color: "hsl(var(--popover-foreground))" }}
                itemStyle={{ color: "hsl(var(--popover-foreground))" }}
                labelFormatter={(s: number) => formatClock(s)}
                formatter={(v: number) => [`${v} bpm`, "Heart rate"]}
              />
              <Line dataKey="bpm" type="monotone" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <ul className="space-y-2 text-sm" aria-label="Time in each zone">
        {ZONES.map(({ name }, i) => (
          <li key={name} className="grid grid-cols-[4.5rem_1fr_2.75rem] items-center gap-3">
            <span>{name}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${shares[i] * 100}%` }} /></span>
            <span className="text-right font-semibold tabular-nums">{Math.round(shares[i] * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
