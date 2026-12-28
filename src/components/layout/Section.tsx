import { useId } from "react";
import { cn } from "@/lib/utils";

interface SectionProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** A titled group. Every block on every page is one of these, so headings always look alike. */
export const Section = ({ title, description, action, className, children }: SectionProps) => {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("space-y-3", className)}>
      <div className="flex min-h-9 items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="text-lg font-bold leading-tight">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
};

/** A label with a control on the right, used in settings-style lists. */
export const Row = ({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="text-sm font-medium">{label}</label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);
