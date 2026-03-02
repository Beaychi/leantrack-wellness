import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { 
  User, Moon, Sun, Palette, Mail, Send, Clock
} from "lucide-react";
import { getStoredData, saveStoredData, getDefaultData } from "@/lib/storage";
import { toast } from "sonner";
import { startNotificationService } from "@/lib/notifications";
import { supabase } from "@/integrations/supabase/client";
import { gatherExportData } from "@/lib/export-data";

export default function Profile() {
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState(getStoredData() || getDefaultData());
  
  // Email reports state
  const [email, setEmail] = useState("");
  const [weeklyReports, setWeeklyReports] = useState(true);
  const [monthlyReports, setMonthlyReports] = useState(true);
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  const [isSendingReport, setIsSendingReport] = useState(false);
  const [emailSubscriptionId, setEmailSubscriptionId] = useState<string | null>(null);
  const [savedEmail, setSavedEmail] = useState("");
  const [savedWeeklyReports, setSavedWeeklyReports] = useState(true);
  const [savedMonthlyReports, setSavedMonthlyReports] = useState(true);

  useEffect(() => {
    const data = getStoredData();
    if (data) setSettings(data);
    loadEmailSubscription();
  }, []);

  const loadEmailSubscription = async () => {
    try {
      const { data, error } = await supabase
        .from('email_subscriptions')
        .select('*')
        .limit(1)
        .maybeSingle();
      
      if (data) {
        setEmail(data.email);
        setWeeklyReports(data.weekly_reports);
        setMonthlyReports(data.monthly_reports);
        setEmailSubscriptionId(data.id);
        setSavedEmail(data.email);
        setSavedWeeklyReports(data.weekly_reports);
        setSavedMonthlyReports(data.monthly_reports);
      }
    } catch (error) {
      console.error('Error loading email subscription:', error);
    }
  };

  const handleSaveEmail = async () => {
    if (!email.trim()) {
      toast.error("Please enter a valid email address");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }
    const isUnchanged = email === savedEmail && weeklyReports === savedWeeklyReports && monthlyReports === savedMonthlyReports;
    if (isUnchanged && emailSubscriptionId) {
      toast.info("Preferences already saved");
      return;
    }
    setIsSavingEmail(true);
    try {
      const isFirstSave = !emailSubscriptionId;
      const { data, error } = await supabase
        .from('email_subscriptions')
        .upsert({ email, weekly_reports: weeklyReports, monthly_reports: monthlyReports }, { onConflict: 'email' })
        .select()
        .single();
      if (error) throw error;
      setEmailSubscriptionId(data.id);
      setSavedEmail(email);
      setSavedWeeklyReports(weeklyReports);
      setSavedMonthlyReports(monthlyReports);
      toast.success(isFirstSave ? "Email preferences saved successfully!" : "Preferences updated successfully!");
    } catch (error: any) {
      console.error('Error saving email:', error);
      toast.error(error.message || "Failed to save email preferences");
    } finally {
      setIsSavingEmail(false);
    }
  };

  const handleSendReport = async (reportType: "weekly" | "monthly") => {
    if (!email.trim()) {
      toast.error("Please save your email first");
      return;
    }
    setIsSendingReport(true);
    try {
      const reportData = gatherExportData();
      const { data, error } = await supabase.functions.invoke('send-email-report', {
        body: { email, reportType, reportData, subscriptionId: emailSubscriptionId }
      });
      if (error) throw error;
      toast.success(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} report sent to ${email}!`);
    } catch (error: any) {
      console.error('Error sending report:', error);
      toast.error(error.message || "Failed to send report");
    } finally {
      setIsSendingReport(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (!emailSubscriptionId) {
      toast.info("No subscription to remove");
      return;
    }
    setIsSavingEmail(true);
    try {
      const { error } = await supabase.from('email_subscriptions').delete().eq('id', emailSubscriptionId);
      if (error) throw error;
      setEmail("");
      setWeeklyReports(true);
      setMonthlyReports(true);
      setEmailSubscriptionId(null);
      setSavedEmail("");
      setSavedWeeklyReports(true);
      setSavedMonthlyReports(true);
      toast.success("Successfully unsubscribed from email reports");
    } catch (error: any) {
      toast.error(error.message || "Failed to unsubscribe");
    } finally {
      setIsSavingEmail(false);
    }
  };

  const handleBedtimeChange = (time: string) => {
    saveStoredData({ bedtime: time });
    setSettings({ ...settings, bedtime: time });
    if (settings.notificationsEnabled) {
      startNotificationService({
        breakfast: settings.mealReminders.breakfast,
        lunch: settings.mealReminders.lunch,
        dinner: settings.mealReminders.dinner,
        bedtime: time,
        wakeupTime: settings.wakeupTime,
        movementInterval: settings.movementInterval || 45,
      }, settings.movementReminders);
    }
    toast.success("Bedtime updated!");
  };

  const handleWakeupTimeChange = (time: string) => {
    saveStoredData({ wakeupTime: time });
    setSettings({ ...settings, wakeupTime: time });
    if (settings.notificationsEnabled) {
      startNotificationService({
        breakfast: settings.mealReminders.breakfast,
        lunch: settings.mealReminders.lunch,
        dinner: settings.mealReminders.dinner,
        bedtime: settings.bedtime,
        wakeupTime: time,
        movementInterval: settings.movementInterval || 45,
      }, settings.movementReminders);
    }
    toast.success("Wake-up time updated!");
  };

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      <div className="bg-primary text-primary-foreground p-6 rounded-b-3xl mb-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <User className="h-8 w-8" />
            Profile
          </h1>
          <p className="text-primary-foreground/90">Your personal preferences</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 space-y-6">
        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <Label>Dark Mode</Label>
                <p className="text-sm text-muted-foreground">Switch between light and dark theme</p>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="rounded-full"
              >
                <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Sleep Schedule */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Moon className="h-5 w-5" />
              Sleep Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="wakeup">Wake-up Time</Label>
              <p className="text-sm text-muted-foreground mb-2">Start your day right</p>
              <Input
                id="wakeup"
                type="time"
                value={settings.wakeupTime}
                onChange={(e) => handleWakeupTimeChange(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="bedtime">Bedtime</Label>
              <p className="text-sm text-muted-foreground mb-2">We'll remind you to wind down</p>
              <Input
                id="bedtime"
                type="time"
                value={settings.bedtime}
                onChange={(e) => handleBedtimeChange(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Email Reports */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email Reports
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email">Your Email</Label>
              <p className="text-sm text-muted-foreground mb-2">Receive weekly and monthly progress reports</p>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="weekly-reports">Weekly Reports</Label>
                <p className="text-sm text-muted-foreground">Get a summary every week</p>
              </div>
              <Switch id="weekly-reports" checked={weeklyReports} onCheckedChange={setWeeklyReports} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="monthly-reports">Monthly Reports</Label>
                <p className="text-sm text-muted-foreground">Get a summary every month</p>
              </div>
              <Switch id="monthly-reports" checked={monthlyReports} onCheckedChange={setMonthlyReports} />
            </div>

            <div className="flex gap-2">
              <Button className="flex-1" onClick={handleSaveEmail} disabled={isSavingEmail}>
                {isSavingEmail ? "Saving..." : "Save Email Preferences"}
              </Button>
              {emailSubscriptionId && (
                <Button variant="destructive" onClick={handleUnsubscribe} disabled={isSavingEmail}>
                  Unsubscribe
                </Button>
              )}
            </div>

            {emailSubscriptionId && (
              <p className="text-sm text-muted-foreground text-center">
                ✓ Reports will be sent automatically based on your preferences
              </p>
            )}

            <Separator />

            <div className="space-y-2">
              <p className="text-sm font-medium">Send Report Now</p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => handleSendReport("weekly")} disabled={isSendingReport || !email}>
                  <Send className="mr-2 h-4 w-4" />
                  Weekly
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => handleSendReport("monthly")} disabled={isSendingReport || !email}>
                  <Send className="mr-2 h-4 w-4" />
                  Monthly
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
