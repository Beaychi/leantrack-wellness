import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Droplets, Dumbbell, History, Calendar } from "lucide-react";
import { getStoredData } from "@/lib/storage";
import { format, parseISO, subDays } from "date-fns";

interface DailyHistory {
  date: string;
  waterGlasses: number;
  exerciseCount: number;
  exerciseMinutes: number;
}

export function DailyHistoryDialog() {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<DailyHistory[]>([]);

  const loadHistory = () => {
    const data = getStoredData();
    if (!data) return;

    const historyMap: Record<string, DailyHistory> = {};
    
    // Get last 14 days
    for (let i = 0; i < 14; i++) {
      const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
      historyMap[date] = {
        date,
        waterGlasses: 0,
        exerciseCount: 0,
        exerciseMinutes: 0,
      };
    }

    // Fill in water logs
    if (data.waterLogs) {
      Object.entries(data.waterLogs).forEach(([date, glasses]) => {
        if (historyMap[date]) {
          historyMap[date].waterGlasses = glasses;
        }
      });
    }

    // Fill in exercise logs
    if (data.exerciseLogs) {
      data.exerciseLogs.forEach((log) => {
        const date = log.completedAt.split('T')[0];
        if (historyMap[date]) {
          historyMap[date].exerciseCount += 1;
          historyMap[date].exerciseMinutes += log.durationMinutes;
        }
      });
    }

    // Sort by date descending
    const sortedHistory = Object.values(historyMap).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    setHistory(sortedHistory);
  };

  useEffect(() => {
    if (open) {
      loadHistory();
    }
  }, [open]);

  // Listen for updates
  useEffect(() => {
    const handleUpdate = () => {
      if (open) loadHistory();
    };

    window.addEventListener('waterUpdated', handleUpdate);
    window.addEventListener('exerciseCompleted', handleUpdate);

    return () => {
      window.removeEventListener('waterUpdated', handleUpdate);
      window.removeEventListener('exerciseCompleted', handleUpdate);
    };
  }, [open]);

  const today = format(new Date(), 'yyyy-MM-dd');

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
          <CardContent className="p-4 text-center">
            <History className="h-6 w-6 mx-auto mb-2 text-primary" />
            <div className="text-sm font-medium">Daily History</div>
            <div className="text-xs text-muted-foreground">View past activity</div>
          </CardContent>
        </Card>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Daily Activity History
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh]">
          <div className="space-y-2 pr-4">
            {history.map((day) => {
              const isToday = day.date === today;
              const dateLabel = isToday 
                ? "Today" 
                : format(parseISO(day.date), 'EEE, MMM d');

              return (
                <Card key={day.date} className={isToday ? "border-primary/50 bg-primary/5" : ""}>
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-sm font-medium ${isToday ? "text-primary" : ""}`}>
                        {dateLabel}
                      </span>
                      {isToday && (
                        <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2">
                        <Droplets className="h-4 w-4 text-accent" />
                        <div>
                          <div className="text-sm font-medium">{day.waterGlasses}</div>
                          <div className="text-xs text-muted-foreground">glasses</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Dumbbell className="h-4 w-4 text-secondary" />
                        <div>
                          <div className="text-sm font-medium">{day.exerciseCount}</div>
                          <div className="text-xs text-muted-foreground">
                            {day.exerciseMinutes > 0 ? `${day.exerciseMinutes} min` : 'exercises'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
