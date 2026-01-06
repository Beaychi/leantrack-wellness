import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { SoundSettings } from "@/components/SoundSettings";
import { 
  RotateCcw, 
  Bell, 
  Moon, 
  Sun,
  Clock,
  AlertCircle,
  Settings as SettingsIcon,
  Palette,
  Lightbulb,
  Mail,
  Send
} from "lucide-react";
import { getStoredData, saveStoredData, resetCycle, getDefaultData, type SoundSettings as SoundSettingsType } from "@/lib/storage";
import { toast } from "sonner";
import { 
  requestNotificationPermission, 
  startNotificationService, 
  stopNotificationService,
  sendTestNotification 
} from "@/lib/notifications";
import { type SoundOption } from "@/lib/push-notifications";
import { supabase } from "@/integrations/supabase/client";
import { gatherExportData } from "@/lib/export-data";

export default function Settings() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState(getStoredData() || getDefaultData());
  const [showResetCycleDialog, setShowResetCycleDialog] = useState(false);
  const [showResetAppDialog, setShowResetAppDialog] = useState(false);
  
  // Email reports state
  const [email, setEmail] = useState("");
  const [weeklyReports, setWeeklyReports] = useState(true);
  const [monthlyReports, setMonthlyReports] = useState(true);
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  const [isSendingReport, setIsSendingReport] = useState(false);
  const [emailSubscriptionId, setEmailSubscriptionId] = useState<string | null>(null);
  
  // Track saved values to detect changes
  const [savedEmail, setSavedEmail] = useState("");
  const [savedWeeklyReports, setSavedWeeklyReports] = useState(true);
  const [savedMonthlyReports, setSavedMonthlyReports] = useState(true);

  useEffect(() => {
    const data = getStoredData();
    if (data) setSettings(data);
    
    // Load saved email subscription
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
        // Store saved values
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

    // Check if preferences are unchanged
    const isUnchanged = email === savedEmail && 
                        weeklyReports === savedWeeklyReports && 
                        monthlyReports === savedMonthlyReports;
    
    if (isUnchanged && emailSubscriptionId) {
      toast.info("Preferences already saved");
      return;
    }

    setIsSavingEmail(true);
    try {
      const isFirstSave = !emailSubscriptionId;
      
      // Use upsert with email as the conflict key
      const { data, error } = await supabase
        .from('email_subscriptions')
        .upsert(
          { 
            email, 
            weekly_reports: weeklyReports, 
            monthly_reports: monthlyReports 
          },
          { onConflict: 'email' }
        )
        .select()
        .single();
      
      if (error) throw error;
      
      // Update saved values
      setEmailSubscriptionId(data.id);
      setSavedEmail(email);
      setSavedWeeklyReports(weeklyReports);
      setSavedMonthlyReports(monthlyReports);
      
      if (isFirstSave) {
        toast.success("Email preferences saved successfully!");
      } else {
        toast.success("Preferences updated successfully!");
      }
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
      const { error } = await supabase
        .from('email_subscriptions')
        .delete()
        .eq('id', emailSubscriptionId);
      
      if (error) throw error;
      
      // Reset state
      setEmail("");
      setWeeklyReports(true);
      setMonthlyReports(true);
      setEmailSubscriptionId(null);
      setSavedEmail("");
      setSavedWeeklyReports(true);
      setSavedMonthlyReports(true);
      
      toast.success("Successfully unsubscribed from email reports");
    } catch (error: any) {
      console.error('Error unsubscribing:', error);
      toast.error(error.message || "Failed to unsubscribe");
    } finally {
      setIsSavingEmail(false);
    }
  };

  const handleResetCycle = () => {
    setShowResetCycleDialog(true);
  };

  const confirmResetCycle = () => {
    resetCycle();
    toast.success("7-day cycle has been reset!");
    setShowResetCycleDialog(false);
    navigate("/");
  };

  const handleResetOnboarding = () => {
    setShowResetAppDialog(true);
  };

  const confirmResetApp = () => {
    localStorage.removeItem('leantrack_data');
    toast.success("App reset! Refreshing...");
    setShowResetAppDialog(false);
    setTimeout(() => window.location.reload(), 500);
  };

  const handleToggleNotifications = async (enabled: boolean) => {
    if (enabled) {
      const granted = await requestNotificationPermission();
      
      if (granted) {
        saveStoredData({ notificationsEnabled: true });
        setSettings({ ...settings, notificationsEnabled: true });
        
        // Start the notification service
        startNotificationService({
          breakfast: settings.mealReminders.breakfast,
          lunch: settings.mealReminders.lunch,
          dinner: settings.mealReminders.dinner,
          bedtime: settings.bedtime,
          wakeupTime: settings.wakeupTime,
          movementInterval: settings.movementInterval || 45,
        }, settings.movementReminders);
        
        // Send a test notification
        sendTestNotification();
        toast.success("Notifications enabled! You'll get timely reminders.");
      } else {
        toast.error("Please enable notifications in your browser settings to continue.");
      }
    } else {
      saveStoredData({ notificationsEnabled: false });
      setSettings({ ...settings, notificationsEnabled: false });
      stopNotificationService();
      toast.success("Notifications disabled");
    }
  };

  const handleBedtimeChange = (time: string) => {
    saveStoredData({ bedtime: time });
    setSettings({ ...settings, bedtime: time });
    
    // Restart notification service with new bedtime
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
    
    // Restart notification service with new wake-up time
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

  const handleMealTimeChange = (meal: 'breakfast' | 'lunch' | 'dinner', time: string) => {
    const newReminders = { ...settings.mealReminders, [meal]: time };
    saveStoredData({ mealReminders: newReminders });
    setSettings({ ...settings, mealReminders: newReminders });
    
    // Restart notification service with new times
    if (settings.notificationsEnabled) {
      startNotificationService({
        breakfast: meal === 'breakfast' ? time : settings.mealReminders.breakfast,
        lunch: meal === 'lunch' ? time : settings.mealReminders.lunch,
        dinner: meal === 'dinner' ? time : settings.mealReminders.dinner,
        bedtime: settings.bedtime,
        wakeupTime: settings.wakeupTime,
        movementInterval: settings.movementInterval || 45,
      }, settings.movementReminders);
    }
    
    toast.success(`${meal.charAt(0).toUpperCase() + meal.slice(1)} time updated!`);
  };

  const handleToggleMovementReminders = (enabled: boolean) => {
    saveStoredData({ movementReminders: enabled });
    setSettings({ ...settings, movementReminders: enabled });
    
    // Restart notification service
    if (settings.notificationsEnabled) {
      startNotificationService({
        breakfast: settings.mealReminders.breakfast,
        lunch: settings.mealReminders.lunch,
        dinner: settings.mealReminders.dinner,
        bedtime: settings.bedtime,
        wakeupTime: settings.wakeupTime,
        movementInterval: settings.movementInterval || 45,
      }, enabled);
    }
    
    toast.success(enabled ? "Movement reminders enabled!" : "Movement reminders disabled");
  };

  const handleMovementIntervalChange = (interval: number) => {
    saveStoredData({ movementInterval: interval });
    setSettings({ ...settings, movementInterval: interval });
    
    // Restart notification service with new interval
    if (settings.notificationsEnabled && settings.movementReminders) {
      startNotificationService({
        breakfast: settings.mealReminders.breakfast,
        lunch: settings.mealReminders.lunch,
        dinner: settings.mealReminders.dinner,
        bedtime: settings.bedtime,
        wakeupTime: settings.wakeupTime,
        movementInterval: interval,
      }, settings.movementReminders);
    }
    
    toast.success(`Movement reminder set to every ${interval} minutes`);
  };

  const handleSoundChange = (type: keyof SoundSettingsType, sound: SoundOption) => {
    const newSoundSettings = { 
      ...settings.soundSettings, 
      [type]: sound 
    };
    saveStoredData({ soundSettings: newSoundSettings });
    setSettings({ ...settings, soundSettings: newSoundSettings });
  };

  const { theme, setTheme } = useTheme();

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      <div className="bg-primary text-primary-foreground p-6 rounded-b-3xl mb-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <SettingsIcon className="h-8 w-8" />
            Settings
          </h1>
          <p className="text-primary-foreground/90">Customize your LeanTrack experience</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 space-y-6">
        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="notifications">Enable Notifications</Label>
                <p className="text-sm text-muted-foreground">Get reminders for meals and activities</p>
              </div>
              <Switch
                id="notifications"
                checked={settings.notificationsEnabled}
                onCheckedChange={handleToggleNotifications}
              />
            </div>

            {settings.notificationsEnabled && (
              <>
                <Separator />
                
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="breakfast-time">Breakfast Time</Label>
                    <Input
                      id="breakfast-time"
                      type="time"
                      value={settings.mealReminders.breakfast}
                      onChange={(e) => handleMealTimeChange('breakfast', e.target.value)}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="lunch-time">Lunch Time</Label>
                    <Input
                      id="lunch-time"
                      type="time"
                      value={settings.mealReminders.lunch}
                      onChange={(e) => handleMealTimeChange('lunch', e.target.value)}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="dinner-time">Dinner Time</Label>
                    <Input
                      id="dinner-time"
                      type="time"
                      value={settings.mealReminders.dinner}
                      onChange={(e) => handleMealTimeChange('dinner', e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="movement-reminders">Movement Reminders</Label>
                      <p className="text-sm text-muted-foreground">Get reminded to move during work hours (9 AM - 6 PM)</p>
                    </div>
                    <Switch
                      id="movement-reminders"
                      checked={settings.movementReminders}
                      onCheckedChange={handleToggleMovementReminders}
                    />
                  </div>

                  {settings.movementReminders && (
                    <div>
                      <Label htmlFor="movement-interval">Reminder Interval</Label>
                      <select
                        id="movement-interval"
                        value={settings.movementInterval || 45}
                        onChange={(e) => handleMovementIntervalChange(parseInt(e.target.value))}
                        className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        <option value={15}>Every 15 minutes</option>
                        <option value={20}>Every 20 minutes</option>
                        <option value={30}>Every 30 minutes</option>
                        <option value={45}>Every 45 minutes</option>
                        <option value={60}>Every 60 minutes</option>
                      </select>
                    </div>
                  )}
                </div>
              </>
            )}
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
              <Switch
                id="weekly-reports"
                checked={weeklyReports}
                onCheckedChange={setWeeklyReports}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="monthly-reports">Monthly Reports</Label>
                <p className="text-sm text-muted-foreground">Get a summary every month</p>
              </div>
              <Switch
                id="monthly-reports"
                checked={monthlyReports}
                onCheckedChange={setMonthlyReports}
              />
            </div>

            <div className="flex gap-2">
              <Button 
                className="flex-1" 
                onClick={handleSaveEmail}
                disabled={isSavingEmail}
              >
                {isSavingEmail ? "Saving..." : "Save Email Preferences"}
              </Button>
              {emailSubscriptionId && (
                <Button 
                  variant="destructive"
                  onClick={handleUnsubscribe}
                  disabled={isSavingEmail}
                >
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
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => handleSendReport("weekly")}
                  disabled={isSendingReport || !email}
                >
                  <Send className="mr-2 h-4 w-4" />
                  Weekly
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => handleSendReport("monthly")}
                  disabled={isSendingReport || !email}
                >
                  <Send className="mr-2 h-4 w-4" />
                  Monthly
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sound Settings */}
        <SoundSettings 
          sounds={settings.soundSettings || getDefaultData().soundSettings}
          onSoundChange={handleSoundChange}
        />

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

        {/* Cycle Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Cycle Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="bg-muted/50 p-3 rounded-lg">
              <p className="text-sm text-muted-foreground">
                Started on: <span className="font-medium text-foreground">
                  {new Date(settings.startDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </p>
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={handleResetCycle}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Restart 7-Day Cycle
            </Button>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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

        {/* App Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              App Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="destructive"
              className="w-full"
              onClick={handleResetOnboarding}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset App Completely
            </Button>

            <div className="bg-muted/30 p-4 rounded-lg text-center">
              <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                LeanTrack v1.0 • Made by Beaychi
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Tips Card */}
        <Card className="bg-primary/10 border-primary/30">
          <CardContent className="p-6 text-center">
            <Lightbulb className="h-8 w-8 mx-auto mb-3 text-primary" />
            <h3 className="font-bold mb-2">Pro Tips</h3>
            <ul className="text-sm text-left space-y-2">
              <li>• Set meal reminders 10-15 minutes before your usual eating time</li>
              <li>• Enable bedtime alerts to maintain a consistent sleep schedule</li>
              <li>• Reset the cycle only if you need to start fresh with Day 1</li>
            </ul>
          </CardContent>
        </Card>

        {/* Confirmation Dialogs */}
        <ConfirmDialog
          open={showResetCycleDialog}
          onOpenChange={setShowResetCycleDialog}
          title="Restart 7-Day Cycle?"
          description="This will reset your progress and start from Day 1. Your meal and exercise history will be kept."
          confirmText="Restart Cycle"
          onConfirm={confirmResetCycle}
          variant="destructive"
        />

        <ConfirmDialog
          open={showResetAppDialog}
          onOpenChange={setShowResetAppDialog}
          title="Reset App Completely?"
          description="This will clear ALL your data including meal logs, exercise history, and settings. The app will restart fresh."
          confirmText="Reset Everything"
          onConfirm={confirmResetApp}
          variant="destructive"
        />
      </div>
    </div>
  );
}
