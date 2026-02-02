import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Flame, TrendingUp, Dumbbell } from "lucide-react";
import { MealCard } from "@/components/MealCard";
import { NotificationPrompt } from "@/components/NotificationPrompt";
import { CheatLogDialog } from "@/components/CheatLogDialog";
import { WaterTracker } from "@/components/WaterTracker";
import { DailyHistoryDialog } from "@/components/DailyHistoryDialog";
import { InstallPrompt } from "@/components/InstallPrompt";
import { AnimatedStat, AnimatedCard } from "@/components/AnimatedStat";
import { getCurrentDayNumber, getStoredData } from "@/lib/storage";
import { getTodaysMeals, getDayPlan } from "@/lib/dietPlan";
import { useStorageSync } from "@/hooks/use-storage-sync";

export default function Home() {
  const navigate = useNavigate();
  const [dayNumber, setDayNumber] = useState(1);
  const [todaysMeals, setTodaysMeals] = useState(getTodaysMeals(1));
  const [streak, setStreak] = useState(0);
  const [completedMealsCount, setCompletedMealsCount] = useState(0);
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);

  const loadData = useCallback(() => {
    const data = getStoredData();
    if (data) {
      const currentDay = getCurrentDayNumber(data.startDate);
      setDayNumber(currentDay);
      setTodaysMeals(getTodaysMeals(currentDay));
      setStreak(data.streakDays || 0);
      
      const today = new Date().toISOString().split('T')[0];
      setCompletedMealsCount(data.completedMeals[today]?.length || 0);
      
      // Show notification prompt if not enabled and onboarding completed
      if (data.onboardingCompleted && !data.notificationsEnabled) {
        setShowNotificationPrompt(true);
      }
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Listen for real-time updates
  useStorageSync(['mealCompleted', 'dataUpdated', 'waterUpdated', 'exerciseCompleted'], loadData);

  const dayPlan = getDayPlan(dayNumber);
  const motivationalQuotes = [
    "Every meal is a step closer to your goal!",
    "You're doing amazing! Keep it up!",
    "Small progress is still progress!",
    "Believe in yourself! You've got this!",
    "Your body is a temple. Fuel it right!",
  ];

  const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      {/* Hero Section */}
      <div className="bg-primary text-primary-foreground p-6 rounded-b-3xl mb-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-1">LeanTrack</h1>
              <p className="text-primary-foreground/90 text-sm">Your wellness journey</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">Day {dayNumber}</div>
              <div className="text-primary-foreground/90 text-sm">of 7</div>
            </div>
          </div>

          <div className="bg-primary-foreground/10 backdrop-blur-sm rounded-2xl p-4 mt-4">
            <p className="text-center font-medium">{randomQuote}</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 space-y-6">
        {/* Install PWA Prompt */}
        <InstallPrompt />

        {/* Notification Prompt */}
        {showNotificationPrompt && (
          <NotificationPrompt onDismiss={() => setShowNotificationPrompt(false)} />
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-3">
          <AnimatedCard value={dayNumber}>
            <Card>
              <CardContent className="p-4 text-center">
                <Calendar className="h-6 w-6 mx-auto mb-2 text-primary" />
                <AnimatedStat value={dayNumber} className="text-2xl font-bold">
                  {dayNumber}
                </AnimatedStat>
                <div className="text-xs text-muted-foreground">Current Day</div>
              </CardContent>
            </Card>
          </AnimatedCard>

          <AnimatedCard value={streak}>
            <Card>
              <CardContent className="p-4 text-center">
                <Flame className="h-6 w-6 mx-auto mb-2 text-secondary" />
                <AnimatedStat value={streak} className="text-2xl font-bold">
                  {streak}
                </AnimatedStat>
                <div className="text-xs text-muted-foreground">Day Streak</div>
              </CardContent>
            </Card>
          </AnimatedCard>

          <AnimatedCard value={completedMealsCount}>
            <Card>
              <CardContent className="p-4 text-center">
                <TrendingUp className="h-6 w-6 mx-auto mb-2 text-success" />
                <AnimatedStat value={completedMealsCount} className="text-2xl font-bold">
                  {completedMealsCount}/{todaysMeals.length}
                </AnimatedStat>
                <div className="text-xs text-muted-foreground">Meals Done</div>
              </CardContent>
            </Card>
          </AnimatedCard>
        </div>

        {/* Water Tracker & History */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <WaterTracker dailyGoal={8} />
          <DailyHistoryDialog />
        </div>

        {/* Today's Note */}
        {dayPlan.notes && (
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <p className="text-sm font-medium text-center">{dayPlan.notes}</p>
            </CardContent>
          </Card>
        )}

        {/* Today's Meals */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Today's Meals</h2>
            <Button variant="link" size="sm" onClick={() => navigate('/meals')}>
              View All Days
            </Button>
          </div>
          <div className="space-y-3">
            {todaysMeals.map((meal) => (
              <MealCard key={meal.id} meal={meal} />
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            className="h-20"
            onClick={() => navigate('/exercises')}
          >
            <div className="text-center">
              <Dumbbell className="h-6 w-6 mx-auto mb-1 text-primary" />
              <div className="text-sm font-medium">Exercises</div>
            </div>
          </Button>

          <Button
            variant="outline"
            className="h-20"
            onClick={() => navigate('/progress')}
          >
            <div className="text-center">
              <TrendingUp className="h-6 w-6 mx-auto mb-1 text-primary" />
              <div className="text-sm font-medium">Progress</div>
            </div>
          </Button>
        </div>

        {/* Cheat Log Button */}
        <CheatLogDialog />
      </div>
    </div>
  );
}
