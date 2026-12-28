import { CheckCircle, Clock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useStored } from "@/hooks/use-stored";
import { getFastingState, getProtocolName } from "@/lib/fasting";
import { formatHours } from "@/lib/workout-metrics";

export const FastingHistoryDialog = () => {
  const { completedSessions, totalFastingHours, currentStreak } = useStored(getFastingState);
  const sessions = [...completedSessions].reverse();
  const finished = sessions.filter((s) => s.completed).length;

  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="ghost" size="sm" className="text-primary" aria-label="Fasting history">History</Button></DialogTrigger>
      <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Fasting history</DialogTitle>
          <DialogDescription>
            {sessions.length > 0 ? `${finished} of ${sessions.length} finished, ${Math.round(totalFastingHours)} hours in total, ${currentStreak} in a row` : "Your fasts will be listed here."}
          </DialogDescription>
        </DialogHeader>
        {sessions.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            <Clock className="mx-auto mb-3 h-10 w-10 opacity-60" />
            <p>No fasts yet.</p>
          </div>
        ) : (
          <div className="divide-y rounded-lg border">
            {sessions.map((s) => {
              const start = new Date(s.startTime);
              const seconds = (new Date(s.completedAt ?? s.endTime).getTime() - start.getTime()) / 1000;
              return (
                <div key={s.id} className="flex items-center gap-3 p-3">
                  {s.completed ? <CheckCircle className="h-5 w-5 shrink-0 text-success" /> : <XCircle className="h-5 w-5 shrink-0 text-muted-foreground" />}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{getProtocolName(s.protocolId)}</div>
                    <div className="text-xs text-muted-foreground">
                      {start.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}, {s.completed ? "finished" : "ended early"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold tabular-nums">{formatHours(seconds)}</div>
                    <div className="text-xs text-muted-foreground">of {s.targetDurationHours} h</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
