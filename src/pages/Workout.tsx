import { useState } from "react";
import { ArrowLeft, Download, Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { HeartRateChart } from "@/components/HeartRateChart";
import { RouteLegend, RouteMap } from "@/components/RouteMap";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { toGpx, type Split } from "@/lib/route";
import { getStoredData } from "@/lib/storage";
import { deleteWorkout, getWorkoutDetails } from "@/lib/workout-details";
import { estimateSteps, formatClock, formatDistance, formatPace, formatTimeOfDay } from "@/lib/workout-metrics";

/** Longer bar = faster. The fastest full kilometre is marked in words too. */
const Splits = ({ splits, cycling }: { splits: Split[]; cycling: boolean }) => {
  const speed = (s: Split) => s.distanceKm / Math.max(1, s.seconds);
  const top = Math.max(...splits.map(speed));
  const full = splits.filter((s) => s.distanceKm === 1);
  const fastest = full.length > 1 ? full.reduce((a, b) => (b.seconds < a.seconds ? b : a)) : null;
  return (
    <ul className="space-y-2.5 text-sm">
      {splits.map((s) => (
        <li key={s.km} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3">
          <span className="tabular-nums text-muted-foreground">{s.distanceKm === 1 ? `${s.km} km` : formatDistance(s.distanceKm * 1000)}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-accent" style={{ width: `${(speed(s) / top) * 100}%` }} /></span>
          <span className="text-right font-semibold tabular-nums">
            {formatPace(cycling ? "cycling" : "walking", s.distanceKm * 1000, s.seconds) ?? formatClock(s.seconds)}
            {s === fastest && <span className="ml-1.5 text-xs font-medium text-success">Fastest</span>}
          </span>
        </li>
      ))}
    </ul>
  );
};

/** One finished workout: where you went, how fast, and your heart rate. */
export default function Workout() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const log = useStored(() => getStoredData()?.exerciseLogs.find((l) => l.completedAt === id));
  const details = useStored(() => getWorkoutDetails(id));

  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/exercises", { replace: true }));
  const leading = (
    <button onClick={back} aria-label="Back" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25"><ArrowLeft className="h-5 w-5" /></button>
  );

  if (!log) {
    return (
      <>
        <PageHeader tone="accent" title="Workout" leading={leading} />
        <PageBody><p className="py-10 text-center text-muted-foreground">This workout isn't on this device any more.</p></PageBody>
      </>
    );
  }

  const finished = new Date(log.completedAt);
  const seconds = log.durationMinutes * 60;
  const metres = log.distanceM ?? 0;
  const stats: [string, string][] = [
    ["Time", `${log.durationMinutes} min`],
    ...(metres > 0
      ? ([
          ["Distance", formatDistance(metres)],
          [log.exerciseId === "cycling" ? "Speed" : "Pace", formatPace(log.exerciseId, metres, seconds) ?? "–"],
          ...(log.exerciseId === "walking" ? [["Steps", `~${estimateSteps(metres)}`]] : []),
        ] as [string, string][])
      : []),
    ...(log.calories ? [["Calories", `~${log.calories}`] as [string, string]] : []),
    ...(log.avgHeart ? ([["Average heart rate", `${log.avgHeart} bpm`], ["Highest", `${log.maxHeart} bpm`]] as [string, string][]) : []),
  ];

  const download = () => {
    const file = new Blob([toGpx(details.route, log.exerciseName, finished.getTime() - seconds * 1000)], { type: "application/gpx+xml" });
    const url = URL.createObjectURL(file);
    const link = Object.assign(document.createElement("a"), { href: url, download: `leantrack-${log.exerciseId}-${id.slice(0, 10)}.gpx` });
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Route downloaded. You can open it in Strava, Garmin Connect or Google Earth.");
  };

  return (
    <>
      <PageHeader
        tone="accent" title={log.exerciseName} leading={leading}
        subtitle={`${finished.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}, finished ${formatTimeOfDay(finished.getTime())}`}
      />
      <PageBody>
        {details?.route.length > 0 && (
          <Section title="Your route" action={<RouteLegend route={details.route} className="text-muted-foreground" />}>
            <Card className="overflow-hidden"><RouteMap route={details.route} height={300} /></Card>
          </Section>
        )}

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.map(([label, value]) => (
            <Card key={label} className="flex flex-col-reverse p-4">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-xl font-bold tabular-nums">{value}</dd>
            </Card>
          ))}
        </dl>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          {details?.splits.length > 0 && (
            <Section title="Each kilometre"><Card className="p-4"><Splits splits={details.splits} cycling={log.exerciseId === "cycling"} /></Card></Section>
          )}
          {details?.heart.length > 0 && (
            <Section title="Heart rate"><Card className="p-4"><HeartRateChart samples={details.heart} /></Card></Section>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {details?.route.length > 0 && <Button variant="outline" className="flex-1" onClick={download}><Download /> Download route</Button>}
          <Button variant="ghost" className="flex-1 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirming(true)}><Trash2 /> Delete workout</Button>
        </div>
      </PageBody>
      <ConfirmDialog
        open={confirming} onOpenChange={setConfirming} title="Delete this workout?" variant="destructive" confirmText="Delete"
        description="Its time, distance and route are removed from this device. This can't be undone."
        onConfirm={() => { deleteWorkout(id); toast("Workout deleted"); back(); }}
      />
    </>
  );
}
