import { Pause, Play, Timer } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { exerciseIcon } from "@/components/exercise-icons";
import { useNow } from "@/hooks/use-now";
import { useStored } from "@/hooks/use-stored";
import { getFastingPhase, getFastingState, getProtocolName } from "@/lib/fasting";
import { pauseWorkout, resumeWorkout } from "@/lib/live-engine";
import { describeWorkout } from "@/lib/timer-notifications";
import { formatClock, formatHours } from "@/lib/workout-metrics";
import { useTimerStore } from "@/store/timerStore";

const Fill = ({ value }: { value: number }) => (
  <span className="absolute inset-x-0 bottom-0 h-1 bg-white/20" aria-hidden="true">
    <span className="block h-full bg-secondary" style={{ width: `${Math.min(100, value * 100)}%` }} />
  </span>
);

/** What's running right now, on every page. Tap it for the big screen. */
export const LiveBar = () => {
  const timer = useTimerStore((s) => s.timer);
  const { currentSession: fast } = useStored(getFastingState);
  const { pathname } = useLocation();
  const now = useNow(!!timer || !!fast, 500);

  if (timer) {
    const { elapsed, remaining, stats } = describeWorkout(timer, now);
    const Icon = exerciseIcon(timer.exerciseId);
    return (
      <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-primary p-3 text-primary-foreground shadow-lg">
        <Link to="/live" className="flex min-w-0 flex-1 items-center gap-3" aria-label={`Open live ${timer.name}`}>
          <Icon className="h-6 w-6 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{timer.paused ? `${timer.name} paused` : timer.name}</span>
            <span className="block truncate text-xs opacity-90">{stats}</span>
          </span>
          <span className="text-lg font-bold tabular-nums">{formatClock(remaining ?? elapsed)}</span>
        </Link>
        <button
          onClick={timer.paused ? resumeWorkout : pauseWorkout}
          aria-label={timer.paused ? "Resume" : "Pause"}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/20 transition-colors hover:bg-white/30"
        >
          {timer.paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
        </button>
        {timer.totalDuration > 0 && <Fill value={elapsed / timer.totalDuration} />}
      </div>
    );
  }

  // Home already shows the fast in full.
  if (fast && pathname !== "/") {
    const start = new Date(fast.startTime).getTime();
    const end = new Date(fast.endTime).getTime();
    return (
      <Link
        to="/live"
        className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-primary px-3 py-2.5 text-sm text-primary-foreground shadow-lg"
      >
        <Timer className="h-5 w-5 shrink-0" />
        <span className="min-w-0 flex-1 truncate font-semibold">
          {getProtocolName(fast.protocolId)} fast · {getFastingPhase((now - start) / 3_600_000).name}
        </span>
        <span className="font-bold tabular-nums">{formatHours((end - now) / 1000)} left</span>
        <Fill value={(now - start) / (end - start)} />
      </Link>
    );
  }

  return null;
};
