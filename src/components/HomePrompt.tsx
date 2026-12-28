import { useState } from "react";
import { Bell, Download, Watch, X, type LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { WatchDialog } from "@/components/WatchDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { isIOS, promptInstall, useInstall } from "@/lib/install";
import { notificationsSupported, requestNotificationPermission, showAppNotification } from "@/lib/notifications";
import { hasConnectedBefore, watchSupported } from "@/lib/watch";
import { getStoredData, saveStoredData } from "@/lib/storage";

const DAY = 86_400_000;
const INSTALL_KEY = "pwa_install_dismissed";
const NOTIFY_KEY = "leantrack_notify_dismissed";
const WATCH_KEY = "leantrack_watch_dismissed";

const dismissedWithin = (key: string, days: number) => Date.now() - Number(localStorage.getItem(key) || 0) < days * DAY;

/** At most one suggestion on Home. "Not now" is remembered. */
export const HomePrompt = () => {
  const navigate = useNavigate();
  const data = useStored(getStoredData);
  const { prompt, installed } = useInstall();
  const [, refresh] = useState(0);

  const dismiss = (key: string) => {
    localStorage.setItem(key, String(Date.now()));
    refresh((n) => n + 1);
  };

  const enableNotifications = async () => {
    if (await requestNotificationPermission()) {
      saveStoredData({ notificationsEnabled: true });
      toast.success("Reminders are on");
      showAppNotification({ title: "Reminders are on", body: "You'll hear from LeanTrack at meal times and bedtime.", tag: "leantrack-welcome" });
    } else {
      toast.error("Notifications are blocked. Allow them for this site in your browser settings.");
      dismiss(NOTIFY_KEY);
    }
  };

  const canInstall = !installed && (!!prompt || isIOS()) && !dismissedWithin(INSTALL_KEY, 14);
  const canRemind = notificationsSupported() && data?.onboardingCompleted && !data.notificationsEnabled && !dismissedWithin(NOTIFY_KEY, 14);

  // Phones only: that's where a watch is worth having. A website can't tell whether one is nearby.
  const canWatch = watchSupported() && navigator.maxTouchPoints > 0 && !hasConnectedBefore() && !dismissedWithin(WATCH_KEY, 60);

  const card = (Icon: LucideIcon, title: string, text: string, button: React.ReactNode, key: string) => (
    <Card className="flex items-center gap-3 border-primary/30 bg-primary/5 p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-xs text-muted-foreground">{text}</div>
      </div>
      {button}
      <button aria-label="Not now" onClick={() => dismiss(key)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
        <X className="h-4 w-4" />
      </button>
    </Card>
  );

  if (canInstall) {
    return card(Download, "Put LeanTrack on your home screen", isIOS() ? "On iPhone, notifications only work from there." : "Opens full screen and works offline.", <Button size="sm" onClick={() => (prompt ? promptInstall() : navigate("/install"))}>Install</Button>, INSTALL_KEY);
  }
  if (canRemind) {
    return card(Bell, "Turn on reminders", "Meals, movement breaks and bedtime.", <Button size="sm" onClick={enableNotifications}>Turn on</Button>, NOTIFY_KEY);
  }
  if (canWatch) {
    return card(Watch, "Have a smartwatch?", "Connect it to see your heart rate while you move.", <WatchDialog trigger={<Button size="sm">Connect</Button>} />, WATCH_KEY);
  }
  return null;
};
