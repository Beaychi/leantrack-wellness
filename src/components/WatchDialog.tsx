import { useState } from "react";
import { Bluetooth, HeartPulse, Loader2, Watch } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { isIOS } from "@/lib/install";
import { connectWatch, disconnectWatch, useWatch, watchSupported } from "@/lib/watch";

const HELP: [string, string][] = [
  ["Pixel Watch or Fitbit", "Look for heart rate sharing or broadcast in the watch's settings or its workout screen. It needs a recent software version."],
  ["Huawei or Honor", "On the watch: Settings, then HR Data Broadcasts. Some models don't have it."],
  ["Garmin", "Open the heart rate screen on the watch, then its menu, and choose Broadcast Heart Rate."],
  ["Samsung Galaxy and other Wear OS watches", "Most don't have it built in. Search the Play Store on the watch for a heart rate broadcast app, and start it before connecting."],
  ["Amazfit, Xiaomi and others", "Look for heart rate broadcast or heart rate sharing in the watch's settings or its phone app."],
  ["Apple Watch", "It can't connect to a web app: Apple doesn't share it, and iPhone browsers have no Bluetooth."],
];

const Connect = () => {
  const { status, name, bpm, battery } = useWatch();
  const [result, setResult] = useState<"" | "none" | "failed">("");

  if (!watchSupported()) {
    return (
      <p className="rounded-xl bg-muted p-3 text-sm">
        {isIOS()
          ? "iPhone browsers can't use Bluetooth, so a watch can't connect here. Time, distance, pace and your route still work from the phone."
          : "This browser can't use Bluetooth. Open LeanTrack in Chrome on Android, or in Chrome or Edge on a computer."}
      </p>
    );
  }

  if (status === "on" || status === "lost") {
    return (
      <div className="space-y-4 text-center">
        <div>
          <HeartPulse className="mx-auto h-8 w-8 text-destructive" />
          <div className="mt-1 text-5xl font-extrabold tabular-nums" aria-live="polite">{bpm ?? "–"}</div>
          <div className="text-sm text-muted-foreground">
            {status === "lost" ? "Lost the watch. Trying again…" : bpm ? "beats per minute" : "Waiting for a reading. Wear it snugly."}
          </div>
        </div>
        <p className="text-sm">
          <strong>{name}</strong>
          {battery !== null && <span className="text-muted-foreground"> · battery {battery}%</span>}
        </p>
        <Button variant="outline" className="w-full" onClick={disconnectWatch}>Disconnect</Button>
      </div>
    );
  }

  const connect = async () => {
    setResult("");
    const outcome = await connectWatch();
    if (outcome !== "on") setResult(outcome);
  };

  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Turn on heart rate broadcast on your watch.</li>
        <li>Tap Find my watch and choose it from the list.</li>
      </ol>
      <Button size="lg" className="w-full" onClick={connect} disabled={status === "connecting"}>
        {status === "connecting" ? <Loader2 className="animate-spin" /> : <Bluetooth />} {status === "connecting" ? "Connecting…" : "Find my watch"}
      </Button>
      {result && (
        <p role="alert" className="rounded-xl bg-muted p-3 text-sm">
          {result === "none"
            ? "Watch not in the list? It only appears while it's broadcasting your heart rate. See how to turn that on below."
            : "That didn't connect. Check that Bluetooth is on and the watch is still broadcasting, then try again."}
        </p>
      )}
    </div>
  );
};

/** Connecting a watch: from Settings, the start sheet, the live screen and Home. */
export const WatchDialog = ({ trigger }: { trigger: React.ReactNode }) => (
  <Dialog>
    <DialogTrigger asChild>{trigger}</DialogTrigger>
    <DialogContent className="max-h-[90dvh] max-w-sm overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center justify-center gap-2 sm:justify-start"><Watch className="h-5 w-5" /> Your watch</DialogTitle>
        <DialogDescription>See your heart rate live, and get calories from it.</DialogDescription>
      </DialogHeader>
      <Connect />
      <Accordion type="single" collapsible>
        <AccordionItem value="help" className="border-0">
          <AccordionTrigger className="py-2 text-sm">How to turn it on, by watch</AccordionTrigger>
          <AccordionContent>
            <dl className="space-y-3 text-sm">
              {HELP.map(([brand, how]) => <div key={brand}><dt className="font-semibold">{brand}</dt><dd className="text-muted-foreground">{how}</dd></div>)}
            </dl>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <p className="text-xs text-muted-foreground">Steps and distance come from your phone's GPS. Watches don't share theirs with websites.</p>
    </DialogContent>
  </Dialog>
);

/** One line saying whether a watch is connected, with the way to change it. */
export const WatchStatus = () => {
  const { status, name, bpm } = useWatch();
  const connected = status === "on" || status === "lost";
  return (
    <WatchDialog
      trigger={
        <button className="flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm transition-colors hover:bg-muted">
          <Watch className="h-5 w-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{connected ? name : "Have a watch?"}</span>
            <span className="block text-xs text-muted-foreground">
              {status === "lost" ? "Trying to reconnect…" : connected ? (bpm ? `${bpm} bpm` : "Waiting for a reading") : "Connect it to see your heart rate"}
            </span>
          </span>
          <span className="text-sm font-semibold text-primary">{connected ? "Manage" : "Connect"}</span>
        </button>
      }
    />
  );
};
