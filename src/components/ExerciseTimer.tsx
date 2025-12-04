import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Timer, Play, Pause, RotateCcw, Trophy, ArrowRight } from "lucide-react";
import { sendNotification } from "@/lib/notifications";
import { toast } from "sonner";
import { logExerciseCompletion } from "@/lib/storage";
import confetti from "canvas-confetti";

interface ExerciseTimerProps {
  exerciseId: string;
  exerciseName: string;
  defaultDuration: number; // in minutes
}

const motivationalMessages = [
  "You crushed it! 💪",
  "Amazing work! Keep going!",
  "One step closer to your goals!",
  "You're unstoppable! 🔥",
  "Champions are made of moments like this!",
  "Incredible effort! You should be proud!",
];

export const ExerciseTimer = ({ exerciseId, exerciseName, defaultDuration }: ExerciseTimerProps) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(defaultDuration * 60);
  const [showComplete, setShowComplete] = useState(false);
  const [motivationalMessage, setMotivationalMessage] = useState("");
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = window.setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, timeLeft]);

  const triggerConfetti = () => {
    // Fire confetti from both sides
    const count = 200;
    const defaults = {
      origin: { y: 0.7 },
      zIndex: 9999,
    };

    function fire(particleRatio: number, opts: confetti.Options) {
      confetti({
        ...defaults,
        ...opts,
        particleCount: Math.floor(count * particleRatio),
      });
    }

    fire(0.25, {
      spread: 26,
      startVelocity: 55,
    });
    fire(0.2, {
      spread: 60,
    });
    fire(0.35, {
      spread: 100,
      decay: 0.91,
      scalar: 0.8,
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 25,
      decay: 0.92,
      scalar: 1.2,
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 45,
    });
  };

  const handleTimerComplete = () => {
    setIsRunning(false);
    
    // Log the exercise completion
    logExerciseCompletion(exerciseId, exerciseName, defaultDuration);
    
    // Show completion screen
    setMotivationalMessage(motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)]);
    setShowComplete(true);
    
    // Trigger confetti animation
    setTimeout(() => {
      triggerConfetti();
    }, 100);
    
    sendNotification(
      "🎉 Exercise Complete!",
      `Great job! You completed ${exerciseName}. Keep it up!`
    );
    toast.success(`${exerciseName} complete! 💪`);
  };

  const handleStartPause = () => {
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(defaultDuration * 60);
    setShowComplete(false);
  };

  const handleContinue = () => {
    setOpen(false);
    setShowComplete(false);
    setTimeLeft(defaultDuration * 60);
    navigate('/exercises');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = ((defaultDuration * 60 - timeLeft) / (defaultDuration * 60)) * 100;

  return (
    <Dialog open={open} onOpenChange={(newOpen) => {
      if (!newOpen && !showComplete) {
        setOpen(newOpen);
        setTimeLeft(defaultDuration * 60);
        setIsRunning(false);
      } else if (newOpen) {
        setOpen(newOpen);
      }
      // Don't close if showComplete is true - user must click Continue
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full">
          <Timer className="h-4 w-4 mr-2" />
          Start Timer
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm" onInteractOutside={(e) => {
        if (showComplete) {
          e.preventDefault();
        }
      }}>
        {showComplete ? (
          // Completion Screen
          <div className="py-8 space-y-6 text-center">
            <div className="w-24 h-24 mx-auto bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center animate-bounce">
              <Trophy className="h-12 w-12 text-primary-foreground" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-primary">Well Done!</h2>
              <p className="text-lg font-medium">{exerciseName}</p>
              <p className="text-muted-foreground">{motivationalMessage}</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <p className="text-sm text-muted-foreground">Time completed</p>
              <p className="text-2xl font-bold">{defaultDuration} minutes</p>
            </div>
            <Button onClick={handleContinue} className="w-full" size="lg">
              Continue
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </div>
        ) : (
          // Timer Screen
          <>
            <DialogHeader>
              <DialogTitle>{exerciseName}</DialogTitle>
            </DialogHeader>
            
            <div className="py-8 space-y-6">
              {/* Circular Progress */}
              <div className="relative w-48 h-48 mx-auto">
                <svg className="w-48 h-48 transform -rotate-90">
                  <circle
                    cx="96"
                    cy="96"
                    r="88"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    className="text-muted"
                  />
                  <circle
                    cx="96"
                    cy="96"
                    r="88"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={`${2 * Math.PI * 88}`}
                    strokeDashoffset={`${2 * Math.PI * 88 * (1 - progress / 100)}`}
                    className="text-primary transition-all duration-1000"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-5xl font-bold">{formatTime(timeLeft)}</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      {timeLeft === 0 ? "Complete!" : "remaining"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="flex gap-3 justify-center">
                <Button
                  onClick={handleStartPause}
                  size="lg"
                  className="px-8"
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-5 w-5 mr-2" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-5 w-5 mr-2" />
                      Start
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleReset}
                  size="lg"
                  variant="outline"
                >
                  <RotateCcw className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
