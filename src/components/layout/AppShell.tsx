import { Dumbbell, Home, Settings, TrendingUp, User, Utensils } from "lucide-react";
import { Outlet, useLocation } from "react-router-dom";
import { Suspense, useEffect } from "react";
import { NavLink } from "@/components/NavLink";
import { LiveBar } from "@/components/live/LiveBar";

const TABS = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/meals", icon: Utensils, label: "Meals" },
  { to: "/exercises", icon: Dumbbell, label: "Exercise" },
  { to: "/progress", icon: TrendingUp, label: "Progress" },
  { to: "/profile", icon: User, label: "Profile" },
];

/** Sidebar on wide screens, tab bar on phones, and whatever is live docked beside it. */
export const AppShell = () => {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);

  return (
    <div className="min-h-dvh md:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r bg-card p-4 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2 pt-2">
          <img src="/pwa-192x192.png" alt="" className="h-9 w-9 rounded-xl" />
          <span className="text-lg font-extrabold">LeanTrack</span>
        </div>
        <nav aria-label="Main" className="space-y-1">
          {[...TABS, { to: "/settings", icon: Settings, label: "Settings" }].map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
              activeClassName="bg-primary/10 text-primary hover:bg-primary/10"
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto">
          <LiveBar />
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <main className="mx-auto w-full max-w-5xl flex-1">
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </main>
        <div className="sticky bottom-0 z-40 md:hidden">
          <div className="px-2 pb-2 empty:hidden">
            <LiveBar />
          </div>
          <nav aria-label="Main" className="border-t bg-card pb-[env(safe-area-inset-bottom)]">
            <div className="flex h-16 items-stretch">
              {TABS.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className="flex flex-1 flex-col items-center justify-center gap-1 text-muted-foreground transition-colors"
                  activeClassName="text-primary"
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{label}</span>
                </NavLink>
              ))}
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
};
