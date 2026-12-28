import { useEffect, useState } from "react";
import { Check, ChevronDown, Flag, HeartPulse, MapPin, MapPinOff, Pause, Play, SlidersHorizontal, Timer, Trash2, Watch } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ProgressRing } from "@/components/ProgressRing";
import { RouteLegend, RouteMap } from "@/components/RouteMap";
import { WatchDialog } from "@/components/WatchDialog";
import { exerciseIcon } from "@/components/exercise-icons";
import { LiveOptions } from "@/components/live/LiveOptions";
import { StartWorkoutSheet } from "@/components/live/StartWorkoutSheet";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useNow } from "@/hooks/use-now";
import { useStored } from "@/hooks/use-stored";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { cn } from "@/lib/utils";
import { exercises, type Exercise } from "@/lib/exercises";
import { getFastingPhase, getFastingState, getProtocolName, type FastingSession } from "@/lib/fasting";
import { ZONES, heartZone } from "@/lib/heart-rate";
import { discardWorkout, endFastEarly, finishWorkout, MIN_SAVED_SECONDS, pauseWorkout, resumeWorkout } from "@/lib/live-engine";
import { workoutCalories } from "@/lib/timer-notifications";
import { useWatch, watchSupported } from "@/lib/watch";
import { getWorkoutDetails } from "@/lib/workout-details";
import {
  estimateSteps, formatClock, formatDistance, formatHours, formatPace, formatTimeOfDay,
} from "@/lib/workout-metrics";
import { useLivePrefs, useLiveStatus } from "@/store/liveStore";
import { getElapsed, getRemaining, useTimerStore, type Workout, type WorkoutSummary } from "@/store/timerStore";

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl bg-white/10 px-2 py-3 text-center">
    <div className="text-xl font-bold tabular-nums">{value}</div>
    <div className="text-xs text-white/80">{label}</div>
  </div>
);

const Stats = ({ items }: { items: [string, string][] }) => (
  <div className={cn("grid w-full gap-2", items.length === 4 ? "grid-cols-4 max-[400px]:grid-cols-2" : "grid-cols-3")}>
    {items.map(([label, value]) => <Stat key={label} label={label} value={value} />)}
  </div>
);

const RoundButton = ({ label, onClick, big, children }: { label: string; onClick: () => void; big?: boolean; children: React.ReactNode }) => (
  <button onClick={onClick} className="flex w-24 flex-col items-center gap-2 text-sm font-medium">
    <span
      className={cn(
        "grid place-items-center rounded-full transition-transform active:scale-95",
        big ? "h-20 w-20 bg-white text-primary shadow-lg" : "h-14 w-14 bg-white/20 hover:bg-white/30",
      )}
    >
      {children}
    </span>
    {label}
  </button>
);

const RING = "h-[min(18rem,68vw,42dvh)] w-[min(18rem,68vw,42dvh)]";
const TIME = "font-extrabold leading-none tabular-nums";
/** Smaller once hours are showing, so it stays inside the ring. */
const timeSize = (text: string) => (text.length > 5 ? "text-5xl" : "text-6xl");

const GpsNote = ({ workout }: { workout: Workout }) => {
  const gps = useLiveStatus((s) => s.gps);
  const wanted = useLivePrefs((s) => s.gps);
  if (!workout.tracksDistance) return null;
  if (!wanted) return <p className="text-xs text-white/80">Distance is off. Turn it on in the options at the top right.</p>;
  if (gps === "denied" || gps === "unavailable") {
    return (
      <p className="flex items-center gap-1.5 text-xs text-white/90">
        <MapPinOff className="h-3.5 w-3.5 shrink-0" />
        {gps === "denied" ? "Location is blocked for this site, so distance isn't counted. Time still is." : "This device has no GPS. Time still counts."}
      </p>
    );
  }
  if (gps === "searching") {
    return <p className="flex items-center gap-1.5 text-xs text-white/90"><MapPin className="h-3.5 w-3.5 animate-pulse" /> Looking for GPS…</p>;
  }
  return null;
};

/** Heart rate from the watch, or the way to connect one. */
const HeartLine = () => {
  const { status, bpm } = useWatch();
  if (!watchSupported()) return null;
  const connected = status === "on" || status === "lost";
  const zone = bpm ? heartZone(bpm) : -1;
  return (
    <WatchDialog
      trigger={
        <button className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/20">
          {!connected ? (
            <><Watch className="h-4 w-4" /> Connect a watch</>
          ) : bpm ? (
            <>
              <HeartPulse className="h-4 w-4" />
              <span className="tabular-nums">{bpm} bpm</span>
              <span className="flex gap-0.5" aria-hidden="true">
                {ZONES.map((z, i) => <span key={z.name} className={cn("h-2 w-3.5 rounded-full", i <= zone ? "bg-secondary" : "bg-white/25")} />)}
              </span>
              <span className="font-medium">{ZONES[zone].name}</span>
            </>
          ) : (
            <><HeartPulse className="h-4 w-4 animate-pulse" /> {status === "lost" ? "Finding your watch…" : "Waiting for heart rate…"}</>
          )}
        </button>
      }
    />
  );
};

const WorkoutFace = ({ workout, now }: { workout: Workout; now: number }) => {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const lockScreen = useLiveStatus((s) => s.lockScreen);
  const elapsed = getElapsed(workout, now);
  const remaining = getRemaining(workout, now);
  const Icon = exerciseIcon(workout.exerciseId);
  const time = formatClock(remaining ?? elapsed);
  const kcal = `~${workoutCalories(workout, elapsed)}`;

  const stats: [string, string][] = workout.tracksDistance
    ? [
        ["Distance", formatDistance(workout.distanceM)],
        [workout.exerciseId === "cycling" ? "Speed" : "Pace", formatPace(workout.exerciseId, workout.distanceM, elapsed) ?? "–"],
        ...(workout.exerciseId === "walking" ? [["Steps", `~${estimateSteps(workout.distanceM)}`] as [string, string]] : []),
        ["kcal", kcal],
      ]
    : [
        ["Done", formatClock(elapsed)],
        ["kcal", kcal],
        ["Ends at", remaining === null || workout.paused ? "–" : formatTimeOfDay(now + remaining * 1000)],
      ];

  const finish = () => {
    if (!finishWorkout()) toast(`That was under ${MIN_SAVED_SECONDS} seconds, so it wasn't saved.`);
  };

  return (
    <>
      <div className="flex items-center gap-2 text-xl font-bold">
        <Icon className="h-6 w-6" /> {workout.name}
      </div>
      <ProgressRing
        value={workout.totalDuration ? elapsed / workout.totalDuration : 0}
        stroke={6} color="text-secondary" track="text-white/20" className={RING}
      >
        <div role="timer" aria-label={`${time} ${remaining === null ? "elapsed" : "left"}`} className={cn(TIME, timeSize(time), workout.paused && "animate-pulse")}>
          {time}
        </div>
        <div className="mt-2 text-sm text-white/90">
          {workout.paused ? "Paused" : remaining === null ? "and counting" : `left of ${Math.round(workout.totalDuration / 60)} min`}
        </div>
        {workout.tracksDistance && remaining !== null && !workout.paused && (
          <div className="mt-1 text-xs text-white/80">Ends at {formatTimeOfDay(now + remaining * 1000)}</div>
        )}
      </ProgressRing>
      <div className="flex w-full flex-col items-center gap-3">
        <HeartLine />
        <Stats items={stats} />
        <GpsNote workout={workout} />
        {lockScreen === "blocked" && <p className="text-xs text-white/90">Tap anywhere to bring back the lock-screen card.</p>}
      </div>
      <div className="flex items-start justify-center gap-4">
        <RoundButton label="Discard" onClick={() => setConfirmDiscard(true)}><Trash2 className="h-6 w-6" /></RoundButton>
        {workout.paused ? (
          <RoundButton big label="Resume" onClick={resumeWorkout}><Play className="h-9 w-9 fill-current" /></RoundButton>
        ) : (
          <RoundButton big label="Pause" onClick={pauseWorkout}><Pause className="h-9 w-9 fill-current" /></RoundButton>
        )}
        <RoundButton label="Finish" onClick={finish}><Flag className="h-6 w-6" /></RoundButton>
      </div>
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard this workout?"
        description="It will stop and nothing will be saved. To keep it, tap Finish instead."
        confirmText="Discard"
        variant="destructive"
        onConfirm={discardWorkout}
      />
    </>
  );
};

const SummaryFace = ({ summary, onDone }: { summary: WorkoutSummary; onDone: () => void }) => {
  const navigate = useNavigate();
  const { setSummary } = useTimerStore();
  const id = new Date(summary.finishedAt).toISOString();
  const [route] = useState(() => getWorkoutDetails(id)?.route ?? []);
  const message = summary.reachedGoal ? "Goal reached!" : "Well done!";
  const details = () => {
    setSummary(null);
    navigate(`/workout/${encodeURIComponent(id)}`, { replace: true });
  };
  return (
    <>
      {route.length > 0 ? (
        <div className="w-full space-y-3">
          <div className="text-center">
            <div className="text-2xl font-extrabold">{message}</div>
            <div className="text-sm text-white/90">{summary.name}, saved at {formatTimeOfDay(summary.finishedAt)}</div>
          </div>
          <RouteMap route={route} height={280} className="rounded-3xl" />
          <RouteLegend route={route} className="justify-center" />
        </div>
      ) : (
        <>
          <div className="text-xl font-bold">{summary.name}</div>
          <ProgressRing value={1} stroke={6} color="text-secondary" className={RING}>
            <Check className="mx-auto h-14 w-14" strokeWidth={3} />
            <div className="mt-2 text-2xl font-extrabold">{message}</div>
            <div className="mt-1 text-sm text-white/90">Saved at {formatTimeOfDay(summary.finishedAt)}</div>
          </ProgressRing>
        </>
      )}
      <Stats
        items={[
          ["Time", formatClock(summary.seconds)],
          ...(summary.distanceM > 0
            ? ([
                ["Distance", formatDistance(summary.distanceM)],
                [summary.exerciseId === "cycling" ? "Speed" : "Pace", formatPace(summary.exerciseId, summary.distanceM, summary.seconds) ?? "–"],
              ] as [string, string][])
            : []),
          // With a distance there are already three; a heart rate says more than an estimate.
          summary.avgHeart ? ["Avg bpm", String(summary.avgHeart)] : ["kcal", `~${summary.calories}`],
        ] as [string, string][]}
      />
      <div className="w-full max-w-xs space-y-2">
        <button onClick={onDone} className="h-14 w-full rounded-2xl bg-white text-base font-bold text-primary transition-transform active:scale-95">Done</button>
        <button onClick={details} className="h-11 w-full rounded-2xl text-sm font-semibold hover:bg-white/10">See all details</button>
      </div>
    </>
  );
};

const FastingFace = ({ fast, now }: { fast: FastingSession; now: number }) => {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const start = new Date(fast.startTime).getTime();
  const end = new Date(fast.endTime).getTime();
  const elapsedHours = (now - start) / 3_600_000;
  const phase = getFastingPhase(elapsedHours);
  const time = formatClock(Math.max(0, end - now) / 1000);
  const next = phase.next && phase.next.from < fast.targetDurationHours ? phase.next : null;

  return (
    <>
      <div className="flex items-center gap-2 text-xl font-bold">
        <Timer className="h-6 w-6" /> {getProtocolName(fast.protocolId)} fast
      </div>
      <ProgressRing value={(now - start) / (end - start)} stroke={6} color="text-secondary" track="text-white/20" className={RING}>
        <div role="timer" aria-label={`${time} left`} className={cn(TIME, timeSize(time))}>{time}</div>
        <div className="mt-2 text-sm text-white/90">left of {fast.targetDurationHours} h</div>
        <div className="mt-1 text-xs text-white/80">Ends at {formatTimeOfDay(end)}</div>
      </ProgressRing>
      <div className="w-full space-y-3">
        <div className="rounded-2xl bg-white/10 p-4 text-center">
          <div className="font-bold">{phase.name}</div>
          <div className="text-sm text-white/90">{phase.description}</div>
          {next && (
            <div className="mt-1 text-xs text-white/80">
              {next.name} in {formatHours((next.from - elapsedHours) * 3600)}
            </div>
          )}
        </div>
        <Stats items={[["Fasted", formatHours((now - start) / 1000)], ["Started", formatTimeOfDay(start)], ["Done", `${Math.floor(((now - start) / (end - start)) * 100)}%`]]} />
        <p className="text-center text-xs text-white/80">Water, black coffee and plain tea are fine.</p>
      </div>
      <button onClick={() => setConfirmEnd(true)} className="h-12 w-full max-w-xs rounded-2xl bg-white/20 text-sm font-semibold transition-colors hover:bg-white/30">
        End fast
      </button>
      <ConfirmDialog
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        title="End fast early?"
        description="Your time so far is saved, marked as ended early."
        confirmText="End fast"
        onConfirm={() => {
          endFastEarly();
          toast("Fast ended. Great effort!");
        }}
      />
    </>
  );
};

const EmptyFace = () => {
  const [exercise, setExercise] = useState<Exercise | null>(null);
  return (
    <>
      <div className="space-y-2 text-center">
        <Timer className="mx-auto h-14 w-14 opacity-90" />
        <h1 className="text-2xl font-bold">Nothing running</h1>
        <p className="text-sm text-white/90">Start something and its live time shows here and on your lock screen.</p>
      </div>
      <div className="grid w-full max-w-sm grid-cols-2 gap-3">
        {exercises.slice(0, 4).map((e) => {
          const Icon = exerciseIcon(e.id);
          return (
            <button key={e.id} onClick={() => setExercise(e)} className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 p-4 font-semibold transition-colors hover:bg-white/20">
              <Icon className="h-7 w-7" /> {e.name}
            </button>
          );
        })}
      </div>
      <StartWorkoutSheet exercise={exercise} onClose={() => setExercise(null)} />
    </>
  );
};

/** The big screen: everything about what you're doing right now, readable at arm's length. */
export default function Live() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { timer, summary, setSummary } = useTimerStore();
  const { currentSession: fast } = useStored(getFastingState);
  const [showFast, setShowFast] = useState(false);
  const now = useNow(!!timer || !!fast, 250);
  const keepAwake = useLivePrefs((s) => s.keepAwake);
  useWakeLock(keepAwake && !!timer && !timer.paused);

  // A notification button pressed while the app was closed arrives in the address.
  const action = params.get("action");
  useEffect(() => {
    if (!action) return;
    if (action === "pause") pauseWorkout();
    if (action === "resume") resumeWorkout();
    if (action === "finish") finishWorkout();
    setParams({}, { replace: true });
  }, [action, setParams]);

  const close = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/", { replace: true }));
  const workoutFace = timer || summary;
  const fasting = fast && (showFast || !workoutFace);

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-gradient-to-br from-primary via-primary to-accent text-white">
      <div className="mx-auto flex min-h-full max-w-md flex-col px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <button onClick={close} aria-label="Minimise" className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10">
            <ChevronDown className="h-6 w-6" />
          </button>
          <div className="text-center text-sm font-semibold tabular-nums">
            {formatTimeOfDay(now)}
            <span className="ml-1.5 font-normal text-white/80">
              {new Date(now).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}
            </span>
          </div>
          <Sheet>
            <SheetTrigger aria-label="Live options" className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10">
              <SlidersHorizontal className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-3xl">
              <SheetHeader>
                <SheetTitle>Live options</SheetTitle>
                <SheetDescription>What runs while you're active.</SheetDescription>
              </SheetHeader>
              <LiveOptions />
            </SheetContent>
          </Sheet>
        </div>

        {fast && workoutFace && (
          <div className="mx-auto mt-2 flex rounded-full bg-white/10 p-1 text-sm font-semibold" role="tablist">
            {[["Workout", false], ["Fast", true]].map(([label, value]) => (
              <button
                key={String(label)}
                role="tab"
                aria-selected={showFast === value}
                onClick={() => setShowFast(value as boolean)}
                className={cn("rounded-full px-4 py-1.5", showFast === value && "bg-white text-primary")}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-1 flex-col items-center justify-evenly gap-5 py-4">
          {fasting ? (
            <FastingFace fast={fast} now={now} />
          ) : timer ? (
            <WorkoutFace workout={timer} now={now} />
          ) : summary ? (
            <SummaryFace summary={summary} onDone={() => { setSummary(null); close(); }} />
          ) : (
            <EmptyFace />
          )}
        </div>
      </div>
    </div>
  );
}
