import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Row } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { isValidEmail, saveEmailPreferences, unsubscribeEmail } from "@/lib/email-preferences";
import { gatherExportData } from "@/lib/export-data";
import { getRegistration } from "@/lib/registration";

const KEY = "leantrack_email_prefs";
const UNREACHABLE = "The email service can't be reached right now. Nothing was changed, so please try again later.";

interface Prefs {
  email: string;
  weeklyReports: boolean;
  monthlyReports: boolean;
}

const getSaved = (): Prefs | null => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    return saved?.email ? saved : null;
  } catch {
    return null;
  }
};

export const EmailReports = () => {
  const [saved, setSaved] = useState(getSaved);
  const [form, setForm] = useState<Prefs>(() => {
    const registration = getRegistration();
    return saved ?? { email: registration?.email ?? "", weeklyReports: registration?.weeklyReports ?? true, monthlyReports: registration?.monthlyReports ?? true };
  });
  const [busy, setBusy] = useState<"" | "save" | "send" | "stop">("");
  const [confirmStop, setConfirmStop] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = { ...form, email: form.email.trim() };
    if (!isValidEmail(next.email)) {
      toast.error("Please enter a valid email address");
      return;
    }
    setBusy("save");
    const ok = await saveEmailPreferences(next.email, next.weeklyReports, next.monthlyReports);
    setBusy("");
    if (!ok) {
      toast.error(UNREACHABLE);
      return;
    }
    localStorage.setItem(KEY, JSON.stringify(next));
    setSaved(next);
    toast.success("Email reports saved");
  };

  const sendNow = async () => {
    setBusy("send");
    try {
      const { error } = await supabase.functions.invoke("send-email-report", {
        body: { email: saved.email, reportType: "weekly", reportData: gatherExportData() },
      });
      if (error) throw error;
      toast.success(`Report sent to ${saved.email}`);
    } catch {
      toast.error("The report couldn't be sent. You can download your data in Settings instead.");
    } finally {
      setBusy("");
    }
  };

  const stop = async () => {
    setBusy("stop");
    const ok = await unsubscribeEmail(saved.email);
    setBusy("");
    if (!ok) {
      toast.error("You're still subscribed: the email service can't be reached right now. Please try again later.");
      return;
    }
    localStorage.removeItem(KEY);
    setSaved(null);
    toast.success("You won't get any more email reports");
  };

  return (
    <Card className="p-4">
      <form onSubmit={save}>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="mt-2 divide-y">
          <Row label="Weekly report" htmlFor="weekly"><Switch id="weekly" checked={form.weeklyReports} onCheckedChange={(v) => setForm({ ...form, weeklyReports: v })} /></Row>
          <Row label="Monthly report" htmlFor="monthly"><Switch id="monthly" checked={form.monthlyReports} onCheckedChange={(v) => setForm({ ...form, monthlyReports: v })} /></Row>
        </div>
        <Button type="submit" className="mt-2 w-full" disabled={!!busy}>{busy === "save" && <Loader2 className="animate-spin" />} {saved ? "Update" : "Turn on email reports"}</Button>
      </form>
      {saved && (
        <div className="mt-2 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={sendNow} disabled={!!busy}>{busy === "send" ? <Loader2 className="animate-spin" /> : <Send />} Send one now</Button>
          <Button variant="ghost" className="flex-1 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirmStop(true)} disabled={!!busy}>Unsubscribe</Button>
        </div>
      )}
      <ConfirmDialog
        open={confirmStop} onOpenChange={setConfirmStop} title="Stop email reports?"
        description={`${saved?.email} will stop getting weekly and monthly reports.`} confirmText="Unsubscribe" onConfirm={stop}
      />
    </Card>
  );
};
