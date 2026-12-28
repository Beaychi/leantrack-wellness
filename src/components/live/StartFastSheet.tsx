import { useState } from "react";
import { ArrowLeft, ChevronRight, Clock, Flame, Settings2, Target, Zap, type LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { FASTING_PROTOCOLS, startFastingSession, type FastingProtocol } from "@/lib/fasting";
import { canNotify, requestNotificationPermission } from "@/lib/notifications";
import { showFastingNotification } from "@/lib/timer-notifications";
import { formatTimeOfDay } from "@/lib/workout-metrics";

const ICONS: Record<string, LucideIcon> = { "16-8": Clock, "18-6": Flame, "20-4": Zap, "23-1": Target, custom: Settings2 };
const MIN_HOURS = 1;
const MAX_HOURS = 72;

export const StartFastSheet = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => {
  const navigate = useNavigate();
  const [protocol, setProtocol] = useState<FastingProtocol | null>(null);
  const [customHours, setCustomHours] = useState("16");

  const custom = protocol?.id === "custom";
  const hours = custom ? Number(customHours) : protocol?.fastingHours ?? 0;
  const valid = hours >= MIN_HOURS && hours <= MAX_HOURS;

  const change = (next: boolean) => {
    onOpenChange(next);
    if (!next) setProtocol(null);
  };

  const start = () => {
    if (!protocol || !valid) return;
    if (!canNotify()) requestNotificationPermission().then((ok) => ok && showFastingNotification(false));
    startFastingSession(protocol.id, hours);
    change(false);
    navigate("/live");
  };

  return (
    <Sheet open={open} onOpenChange={change}>
      <SheetContent side="bottom" className="mx-auto max-h-[90dvh] max-w-md overflow-y-auto rounded-t-3xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <SheetHeader>
          <SheetTitle>{protocol ? (custom ? "Custom fast" : `${protocol.name} fast`) : "Start a fast"}</SheetTitle>
          <SheetDescription>{protocol ? protocol.description : "Choose how long to fast."}</SheetDescription>
        </SheetHeader>

        {!protocol ? (
          <div className="mt-4 divide-y rounded-2xl border">
            {FASTING_PROTOCOLS.map((p) => {
              const Icon = ICONS[p.id] ?? Clock;
              return (
                <button key={p.id} onClick={() => setProtocol(p)} className="flex w-full items-center gap-3 p-3.5 text-left first:rounded-t-2xl last:rounded-b-2xl hover:bg-muted">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{p.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {p.id === "custom" ? p.description : `${p.fastingHours} h fast, ${p.eatingHours} h eating`}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {custom && (
              <div className="space-y-1.5">
                <Label htmlFor="fast-hours">Hours ({MIN_HOURS} to {MAX_HOURS})</Label>
                <Input id="fast-hours" type="number" inputMode="numeric" min={MIN_HOURS} max={MAX_HOURS} value={customHours} onChange={(e) => setCustomHours(e.target.value)} className="h-14 text-center text-2xl font-bold" />
              </div>
            )}
            <div className="grid grid-cols-2 divide-x rounded-2xl bg-muted py-4 text-center">
              <div><div className="text-2xl font-bold">{valid ? `${hours} h` : "–"}</div><div className="text-xs text-muted-foreground">Fasting</div></div>
              <div><div className="text-2xl font-bold">{valid ? formatTimeOfDay(Date.now() + hours * 3_600_000) : "–"}</div><div className="text-xs text-muted-foreground">Ends at</div></div>
            </div>
            {hours >= 24 && valid && (
              <p className="text-sm text-muted-foreground">Fasts of a day or longer aren't right for everyone. Check with a doctor first.</p>
            )}
            <div className="flex gap-2">
              <Button variant="outline" size="lg" className="h-14" onClick={() => setProtocol(null)} aria-label="Back"><ArrowLeft /></Button>
              <Button size="lg" className="h-14 flex-1 text-base font-bold" onClick={start} disabled={!valid}>Start fasting</Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};
