import { cn } from "@/lib/utils";

const TONES = {
  primary: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  accent: "bg-accent text-accent-foreground",
  success: "bg-success text-success-foreground",
};

interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  tone?: keyof typeof TONES;
  /** Left of the title */
  leading?: React.ReactNode;
  /** Right of the title */
  action?: React.ReactNode;
  children?: React.ReactNode;
}

/** The coloured top of every page. Same shape everywhere; the colour says which section you're in. */
export const PageHeader = ({ title, subtitle, tone = "primary", leading, action, children }: PageHeaderProps) => (
  <header
    className={cn(
      TONES[tone],
      "rounded-b-3xl px-5 pb-5 pt-[calc(1.25rem+env(safe-area-inset-top))] md:mx-6 md:mt-6 md:rounded-3xl md:px-7 md:py-6",
    )}
  >
    <div className="flex items-center gap-3">
      {leading}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-bold leading-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm opacity-90">{subtitle}</p>}
      </div>
      {action}
    </div>
    {children && <div className="mt-4">{children}</div>}
  </header>
);

/** Page content under the header: one spacing for the whole app. */
export const PageBody = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn("space-y-6 px-4 py-5 md:px-6 md:pb-10", className)}>{children}</div>
);
