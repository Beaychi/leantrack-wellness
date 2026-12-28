import { Row } from "@/components/layout/Section";
import { Switch } from "@/components/ui/switch";
import { useLivePrefs } from "@/store/liveStore";

/** Shared by Settings and the live screen. */
export const LiveOptions = () => {
  const prefs = useLivePrefs();
  return (
    <div className="divide-y">
      <Row
        label="Lock-screen card"
        hint="Time, progress bar and pause button on your lock screen. It uses the phone's media player, so other music pauses."
        htmlFor="live-lock"
      >
        <Switch id="live-lock" checked={prefs.lockScreenCard} onCheckedChange={(v) => prefs.set({ lockScreenCard: v })} />
      </Row>
      <Row
        label="Distance and pace"
        hint="Uses GPS for walking, jogging and cycling."
        htmlFor="live-gps"
      >
        <Switch id="live-gps" checked={prefs.gps} onCheckedChange={(v) => prefs.set({ gps: v })} />
      </Row>
      {prefs.gps && (
        <>
          <Row
            label="Save my route"
            hint="Kept on this device only. The streets behind it come from OpenStreetMap, which can tell roughly which area you're viewing."
            htmlFor="live-route"
          >
            <Switch id="live-route" checked={prefs.saveRoute} onCheckedChange={(v) => prefs.set({ saveRoute: v })} />
          </Row>
          <Row label="Voice updates" hint="Says your time out loud at every kilometre." htmlFor="live-voice">
            <Switch id="live-voice" checked={prefs.voice} onCheckedChange={(v) => prefs.set({ voice: v })} />
          </Row>
        </>
      )}
      <Row label="Keep screen on" hint="While the big live screen is open. GPS stops when the screen is off, so this keeps your route exact." htmlFor="live-awake">
        <Switch id="live-awake" checked={prefs.keepAwake} onCheckedChange={(v) => prefs.set({ keepAwake: v })} />
      </Row>
    </div>
  );
};
