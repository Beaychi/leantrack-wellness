import { useState } from "react";
import { Download, Monitor, Moon, RotateCcw, Sun, Trash2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Row, Section } from "@/components/layout/Section";
import { SoundSettings } from "@/components/SoundSettings";
import { WatchStatus } from "@/components/WatchDialog";
import { LiveOptions } from "@/components/live/LiveOptions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useStored } from "@/hooks/use-stored";
import { parseKey } from "@/lib/date";
import { downloadCSV } from "@/lib/export-data";
import { isIOS } from "@/lib/install";
import { canNotify, notificationsSupported, requestNotificationPermission, showAppNotification } from "@/lib/notifications";
import { disablePush, isPushActive, syncPush } from "@/lib/push-notifications";
import { resetApp } from "@/lib/reset-app";
import { getDefaultData, getStoredData, resetCycle, saveStoredData, type UserProgress } from "@/lib/storage";
import { cn } from "@/lib/utils";

const MEALS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
] as const;

const THEMES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "Auto", icon: Monitor },
];

const Reminders = () => {
  const settings = useStored(getStoredData) ?? getDefaultData();
  const [whenClosed, setWhenClosed] = useState(isPushActive);
  const on = settings.notificationsEnabled && canNotify();

  const update = (values: Partial<UserProgress>) => {
    saveStoredData(values);
    syncPush().then(setWhenClosed);
  };

  const toggle = async (enabled: boolean) => {
    if (!enabled) {
      saveStoredData({ notificationsEnabled: false });
      setWhenClosed(false);
      disablePush();
      return;
    }
    if (!(await requestNotificationPermission())) {
      toast.error("Notifications are blocked. Allow them for this site in your browser settings, then try again.");
      return;
    }
    update({ notificationsEnabled: true });
    showAppNotification({ title: "Reminders are on", body: "This is how LeanTrack will reach you.", tag: "leantrack-welcome" });
  };

  if (!notificationsSupported()) {
    return (
      <Card className="p-4 text-sm text-muted-foreground">
        {isIOS()
          ? "On iPhone, notifications only work once LeanTrack is on your home screen. In Safari tap Share, then Add to Home Screen, and open it from there."
          : "This browser can't show notifications."}
      </Card>
    );
  }

  return (
    <Card className="divide-y px-4 py-1">
      <Row label="Reminders" hint="Meals, waking up and bedtime" htmlFor="notifications">
        <Switch id="notifications" checked={on} onCheckedChange={toggle} />
      </Row>
      {on && (
        <>
          {MEALS.map(({ key, label }) => (
            <Row key={key} label={label} htmlFor={`${key}-time`}>
              <Input
                id={`${key}-time`} type="time" className="w-32" value={settings.mealReminders[key]}
                onChange={(e) => e.target.value && saveStoredData({ mealReminders: { ...settings.mealReminders, [key]: e.target.value } })}
                onBlur={() => syncPush().then(setWhenClosed)}
              />
            </Row>
          ))}
          <Row label="Movement breaks" hint="Between 9:00 and 18:00" htmlFor="movement">
            <Switch id="movement" checked={settings.movementReminders} onCheckedChange={(movementReminders) => update({ movementReminders })} />
          </Row>
          {settings.movementReminders && (
            <Row label="How often" htmlFor="movement-interval">
              <Select value={String(settings.movementInterval)} onValueChange={(v) => update({ movementInterval: Number(v) })}>
                <SelectTrigger id="movement-interval" className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>{[15, 20, 30, 45, 60].map((m) => <SelectItem key={m} value={String(m)}>{m} min</SelectItem>)}</SelectContent>
              </Select>
            </Row>
          )}
          <Row label="Sounds" hint="Played while LeanTrack is open"><SoundSettings /></Row>
          <p className="py-3 text-xs text-muted-foreground">
            {whenClosed
              ? "Reminders also arrive when LeanTrack is closed, with a few for water and checking in."
              : "Reminders arrive while LeanTrack is open or in the background. When it's fully closed they need the reminder server, which can't be reached right now."}
          </p>
        </>
      )}
    </Card>
  );
};

export default function Settings() {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { startDate } = useStored(getStoredData) ?? getDefaultData();
  const [restarting, setRestarting] = useState(false);
  const [resetting, setResetting] = useState(false);

  const download = () => {
    downloadCSV();
    toast.success("Your data was downloaded");
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Make LeanTrack work your way" />
      <PageBody className="grid items-start gap-6 space-y-0 lg:grid-cols-2">
        <Section title="Reminders"><Reminders /></Section>

        <Section title="Live activity"><Card className="px-4 py-1"><LiveOptions /></Card><WatchStatus /></Section>

        <Section title="Appearance">
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map(({ id, label, icon: Icon }) => (
              <button
                key={id} aria-pressed={theme === id} onClick={() => setTheme(id)}
                className={cn("flex flex-col items-center gap-2 rounded-lg border bg-card py-4 text-sm font-medium transition-colors", theme === id ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted")}
              >
                <Icon className="h-5 w-5" /> {label}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Your data">
          <Card className="space-y-2 p-4">
            <p className="text-sm text-muted-foreground">
              Everything is kept on this device. Your current 7-day cycle started on {parseKey(startDate).toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" })}.
            </p>
            <Button variant="outline" className="w-full justify-start" onClick={() => setRestarting(true)}><RotateCcw /> Restart 7-day cycle</Button>
            <Button variant="outline" className="w-full justify-start" onClick={download}><Download /> Download my data</Button>
            <Button variant="ghost" className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setResetting(true)}><Trash2 /> Erase everything</Button>
          </Card>
        </Section>
      </PageBody>
      <p className="pb-6 text-center text-xs text-muted-foreground">LeanTrack, made by Beaychi</p>

      <ConfirmDialog
        open={restarting} onOpenChange={setRestarting} title="Restart the 7-day cycle?"
        description="You go back to Day 1 and your streak starts again. Your meals, exercise, water and weight history are kept."
        confirmText="Restart cycle"
        onConfirm={() => { resetCycle(); toast.success("You're back on Day 1"); navigate("/"); }}
      />

      <Dialog open={resetting} onOpenChange={setResetting}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Erase everything?</DialogTitle>
            <DialogDescription>Meals, exercise, weight, fasting, journal and settings will be deleted from this device. This can't be undone.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Button variant="outline" className="w-full" onClick={download}><Download /> Download my data first</Button>
            <Button variant="destructive" className="w-full" onClick={resetApp}><Trash2 /> Erase everything</Button>
            <Button variant="ghost" className="w-full" onClick={() => setResetting(false)}>Cancel</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
