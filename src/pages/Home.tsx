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
import CalorieDashboard from "@/components/CalorieDashboard";
import { FastingCard } from "@/components/fasting/FastingCard";
import { getCurrentDayNumber, getStoredData } from "@/lib/storage";
import { getTodaysMeals, getDayPlan } from "@/lib/dietPlan";
import { useStorageSync } from "@/hooks/use-storage-sync";
import confetti from "canvas-confetti";
import { toast } from "sonner";

export default function Home() {
  const navigate = useNavigate();
  const [dayNumber, setDayNumber] = useState(1);
  const [todaysMeals, setTodaysMeals] = useState(getTodaysMeals(1));
  const [streak, setStreak] = useState(0);
  const [completedMealsCount, setCompletedMealsCount] = useState(0);
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [celebratedAllMeals, setCelebratedAllMeals] = useState(false);

  const triggerAllMealsCelebration = useCallback(() => {
    // Confetti burst
    confetti({
      particleCount: 150,
      spread: 100,
      origin: { y: 0.6 },
      colors: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'],
    });
    
    // Vibration
    if (navigator.vibrate) {
      navigator.vibrate([200, 100, 200, 100, 300]);
    }
    
    toast.success("🎉 All meals completed!", {
      description: "Amazing job! You've finished all your meals for today!",
      duration: 5000,
    });
  }, []);

  const loadData = useCallback(() => {
    const data = getStoredData();
    if (data) {
      const currentDay = getCurrentDayNumber(data.startDate);
      setDayNumber(currentDay);
      setTodaysMeals(getTodaysMeals(currentDay));
      setStreak(data.streakDays || 0);
      
      const today = new Date().toISOString().split('T')[0];
      const todayCompletedCount = data.completedMeals[today]?.length || 0;
      setCompletedMealsCount(todayCompletedCount);
      
      // Show notification prompt if not enabled and onboarding completed
      if (data.onboardingCompleted && !data.notificationsEnabled) {
        setShowNotificationPrompt(true);
      }
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Listen for all meals completed event
  useEffect(() => {
    const handleAllMealsCompleted = () => {
      if (!celebratedAllMeals) {
        setCelebratedAllMeals(true);
        triggerAllMealsCelebration();
      }
    };

    window.addEventListener('allMealsCompleted', handleAllMealsCompleted);
    return () => window.removeEventListener('allMealsCompleted', handleAllMealsCompleted);
  }, [celebratedAllMeals, triggerAllMealsCelebration]);

  // Reset celebration flag at midnight
  useEffect(() => {
    const checkDate = () => {
      const now = new Date();
      if (now.getHours() === 0 && now.getMinutes() === 0) {
        setCelebratedAllMeals(false);
      }
    };
    
    const interval = setInterval(checkDate, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  // Listen for real-time updates
  useStorageSync(['mealCompleted', 'dataUpdated', 'waterUpdated', 'exerciseCompleted'], loadData);

  const dayPlan = getDayPlan(dayNumber);
  // Get profile name
  const getProfileName = (): string => {
    try {
      const data = localStorage.getItem("leantrack_profile");
      if (data) {
        const profile = JSON.parse(data);
        return profile.fullName?.split(" ")[0] || "";
      }
    } catch {}
    return "";
  };

  const getGreeting = (): string => {
    const hour = new Date().getHours();
    const name = getProfileName();
    const nameStr = name ? `, ${name}` : "";
    if (hour < 6) return `🌙 Rest well${nameStr}! Getting enough sleep is key.`;
    if (hour < 12) return `☀️ Good morning${nameStr}! Ready to crush your goals?`;
    if (hour < 14) return `🍽️ Hey${nameStr}! Don't forget your midday fuel.`;
    if (hour < 17) return `💪 Keep going${nameStr}! You're doing great today.`;
    if (hour < 20) return `🌇 Good evening${nameStr}! How was your day?`;
    return `🌙 Wind down${nameStr}. You earned some rest tonight.`;
  };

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
            <p className="text-center font-medium">{getGreeting()}</p>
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

        {/* Calorie Dashboard */}
        <CalorieDashboard />

        {/* Intermittent Fasting */}
        <FastingCard />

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
