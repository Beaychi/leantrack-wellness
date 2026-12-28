import { cn } from "@/lib/utils";

interface ProgressRingProps {
  /** 0 to 1 */
  value: number;
  /** Ring thickness, as a percentage of its size */
  stroke?: number;
  /** Tailwind text colour classes */
  color?: string;
  track?: string;
  className?: string;
  children?: React.ReactNode;
}

/** Decorative: the number it stands for should always be written in or beside it. */
export const ProgressRing = ({ value, stroke = 10, color = "text-primary", track = "text-muted", className, children }: ProgressRingProps) => {
  const radius = 50 - stroke / 2;
  const length = 2 * Math.PI * radius;
  const filled = Math.max(0, Math.min(1, value || 0));
  return (
    <div className={cn("relative grid place-items-center", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} className={track} />
        {filled > 0 && (
          <circle
            cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={`${length * filled} ${length}`}
            className={cn(color, "transition-[stroke-dasharray] duration-500")}
          />
        )}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
};
