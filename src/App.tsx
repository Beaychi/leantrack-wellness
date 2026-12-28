import { Suspense, lazy, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "./components/layout/AppShell";
import { celebrate } from "./lib/celebrate";
import { startLiveEngine } from "./lib/live-engine";
import { startNotificationService } from "./lib/notifications";
import { resumePlanJob, usePlanJob } from "./lib/plan-job";
import { pushEvents } from "./lib/push-events";
import { syncPushDaily } from "./lib/push-notifications";
import { getRegistration } from "./lib/registration";
import { getStoredData } from "./lib/storage";
import { reconnectWatch } from "./lib/watch";
import { useTimerStore } from "./store/timerStore";
import Home from "./pages/Home";

const Exercises = lazy(() => import("./pages/Exercises"));
const Install = lazy(() => import("./pages/Install"));
const Live = lazy(() => import("./pages/Live"));
const Meals = lazy(() => import("./pages/Meals"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Profile = lazy(() => import("./pages/Profile"));
const Progress = lazy(() => import("./pages/Progress"));
const RecipeDetails = lazy(() => import("./pages/RecipeDetails"));
const Registration = lazy(() => import("./components/Registration").then((m) => ({ default: m.Registration })));
const Settings = lazy(() => import("./pages/Settings"));
const Workout = lazy(() => import("./pages/Workout"));

const queryClient = new QueryClient();

/** Things that can happen on any page: notification taps, celebrations, finished workouts. */
const AppEvents = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const summary = useTimerStore((s) => s.summary);
  const planResult = usePlanJob((s) => s.result);

  useEffect(() => {
    const onMessage = ({ data }: MessageEvent) => data?.type === "NAVIGATE" && navigate(data.url);
    const onMeals = () => {
      celebrate("All meals completed!", "You've finished every meal planned for today.");
      pushEvents.allMealsCompleted();
    };
    const onFast = () => celebrate("Fast complete!", "Amazing discipline. Time to refuel.");
    navigator.serviceWorker?.addEventListener("message", onMessage);
    window.addEventListener("allMealsCompleted", onMeals);
    window.addEventListener("fastCompleted", onFast);
    return () => {
      navigator.serviceWorker?.removeEventListener("message", onMessage);
      window.removeEventListener("allMealsCompleted", onMeals);
      window.removeEventListener("fastCompleted", onFast);
    };
  }, [navigate]);

  // The live screen shows the result itself. Everywhere else, say it was saved.
  useEffect(() => {
    if (!summary || pathname === "/live") return;
    toast.success(summary.reachedGoal ? `${summary.name} complete!` : `${summary.name} saved`, {
      action: { label: "View", onClick: () => navigate("/live") },
    });
  }, [summary]); // eslint-disable-line react-hooks/exhaustive-deps -- once per finished workout, not on every page change

  useEffect(() => {
    if (!planResult) return;
    const show = planResult.ok ? toast.success : toast.error;
    show(planResult.text, {
      duration: 8000,
      action: pathname === "/meals" ? undefined : { label: "View", onClick: () => navigate("/meals") },
    });
    usePlanJob.setState({ result: null });
  }, [planResult]); // eslint-disable-line react-hooks/exhaustive-deps -- once per plan, not on every page change

  return null;
};

const App = () => {
  const [ready, setReady] = useState(() => !!getStoredData()?.onboardingCompleted && !!getRegistration()?.registrationCompleted);

  useEffect(() => {
    if (!ready) return;
    startNotificationService();
    syncPushDaily();
    reconnectWatch();
    resumePlanJob();
    return startLiveEngine();
  }, [ready]);

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster position="top-center" />
          <BrowserRouter>
            <Suspense fallback={null}>
              {!ready ? (
                <Registration onComplete={() => setReady(true)} />
              ) : (
                <>
                  <AppEvents />
                  <Routes>
                    <Route path="/live" element={<Live />} />
                    <Route element={<AppShell />}>
                      <Route path="/" element={<Home />} />
                      <Route path="/meals" element={<Meals />} />
                      <Route path="/recipe/:mealId" element={<RecipeDetails />} />
                      <Route path="/exercises" element={<Exercises />} />
                      <Route path="/workout/:id" element={<Workout />} />
                      <Route path="/progress" element={<Progress />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="/install" element={<Install />} />
                      <Route path="*" element={<NotFound />} />
                    </Route>
                  </Routes>
                </>
              )}
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default App;
