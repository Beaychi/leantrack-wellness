import confetti from "canvas-confetti";
import { toast } from "sonner";

export const celebrate = (title: string, description: string) => {
  confetti({
    particleCount: 120,
    spread: 80,
    origin: { y: 0.6 },
    colors: ["#FFD700", "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4"],
    disableForReducedMotion: true,
  });
  navigator.vibrate?.([200, 100, 200]);
  toast.success(title, { description, duration: 5000 });
};
