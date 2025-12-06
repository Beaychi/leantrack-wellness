import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useState, useEffect } from "react";
import Home from "./pages/Home";
import Meals from "./pages/Meals";
import RecipeDetails from "./pages/RecipeDetails";
import Exercises from "./pages/Exercises";
import Progress from "./pages/Progress";
import Settings from "./pages/Settings";
import Install from "./pages/Install";
import NotFound from "./pages/NotFound";
import { Onboarding } from "./components/Onboarding";
import { BottomNav } from "./components/BottomNav";
import { getStoredData, getDefaultData, saveStoredData } from "./lib/storage";
import { startNotificationService, initializeNotificationTracking } from "./lib/notifications";

const queryClient = new QueryClient();

const App = () => {
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    const data = getStoredData();
    if (!data) {
      // First time user - initialize with defaults
      saveStoredData(getDefaultData());
      setShowOnboarding(true);
    } else if (!data.onboardingCompleted) {
      setShowOnboarding(true);
    }

    // Initialize notification tracking (midnight reset)
    initializeNotificationTracking();

    // Start notification service if enabled
    if (data?.notificationsEnabled) {
      startNotificationService({
        breakfast: data.mealReminders.breakfast,
        lunch: data.mealReminders.lunch,
        dinner: data.mealReminders.dinner,
        bedtime: data.bedtime,
        wakeupTime: data.wakeupTime || '06:00',
        movementInterval: 20,
      }, data.movementReminders);
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          {showOnboarding && (
            <Onboarding onComplete={() => setShowOnboarding(false)} />
          )}
          <div className={showOnboarding ? "hidden" : ""}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/meals" element={<Meals />} />
            <Route path="/recipe/:mealId" element={<RecipeDetails />} />
            <Route path="/exercises" element={<Exercises />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/install" element={<Install />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
            <BottomNav />
          </div>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
