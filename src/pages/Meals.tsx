 import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Search, Lock } from "lucide-react";
import { MealCard } from "@/components/MealCard";
import { dietPlan } from "@/lib/dietPlan";
import { getStoredData, getCurrentDayNumber, getDefaultData } from "@/lib/storage";
 import { FoodPhotoCapture } from "@/components/FoodPhotoCapture";
 import { FoodJournal } from "@/components/FoodJournal";

export default function Meals() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDay, setSelectedDay] = useState("1");
  const [currentDay, setCurrentDay] = useState(1);
   const [journalRefresh, setJournalRefresh] = useState(0);

  useEffect(() => {
    const data = getStoredData() || getDefaultData();
    const dayNum = getCurrentDayNumber(data.startDate);
    setCurrentDay(dayNum);
    setSelectedDay(dayNum.toString());
  }, []);
 
   const handleFoodLogged = useCallback(() => {
     setJournalRefresh(prev => prev + 1);
   }, []);

  const filteredMeals = dietPlan
    .find((d) => d.day === parseInt(selectedDay))
    ?.meals.filter((meal) =>
      meal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      meal.description.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const currentDayPlan = dietPlan.find((d) => d.day === parseInt(selectedDay));
  const isDayLocked = (day: number) => day > currentDay;

  const handleDaySelect = (day: string) => {
    const dayNum = parseInt(day);
    if (!isDayLocked(dayNum)) {
      setSelectedDay(day);
    }
  };

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      <div className="bg-secondary text-secondary-foreground p-6 rounded-b-3xl mb-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">Meal Plans</h1>
          <p className="text-secondary-foreground/90">7-day rotating Nigerian diet plan</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 space-y-6">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search meals..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Day Tabs */}
        <Tabs value={selectedDay} onValueChange={handleDaySelect}>
          <TabsList className="w-full grid grid-cols-7 mb-6">
            {dietPlan.map((day) => {
              const locked = isDayLocked(day.day);
              return (
                <TabsTrigger 
                  key={day.day} 
                  value={day.day.toString()}
                  disabled={locked}
                  className={locked ? "opacity-50 cursor-not-allowed" : ""}
                >
                  {locked ? (
                    <Lock className="h-3 w-3" />
                  ) : (
                    `D${day.day}`
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {dietPlan.map((day) => (
            <TabsContent key={day.day} value={day.day.toString()}>
              <div className="space-y-6">
                {/* Day Info Card */}
                <Card className="bg-muted/50">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-lg">
                        Day {day.day}
                        {day.day === currentDay && (
                          <span className="ml-2 text-xs bg-primary text-primary-foreground px-2 py-1 rounded-full">
                            Today
                          </span>
                        )}
                      </h3>
                      <div className="text-sm text-muted-foreground flex items-center gap-2">
                        💧 {day.waterIntake}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{day.notes}</p>
                  </CardContent>
                </Card>

                {/* Meals */}
                <div className="space-y-3">
                  {filteredMeals && filteredMeals.length > 0 ? (
                    filteredMeals.map((meal) => (
                      <MealCard key={meal.id} meal={meal} />
                    ))
                  ) : (
                    <Card>
                      <CardContent className="p-8 text-center">
                        <p className="text-muted-foreground">No meals found matching "{searchTerm}"</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>

        {/* Water Reminder */}
        <Card className="bg-primary/10 border-primary/30">
          <CardContent className="p-4 text-center">
            <div className="text-3xl mb-2">💧</div>
            <h3 className="font-semibold mb-1">Don't Forget Water!</h3>
            <p className="text-sm text-muted-foreground">
              Aim for {currentDayPlan?.waterIntake} throughout the day
            </p>
          </CardContent>
        </Card>
 
       {/* AI Food Scanner */}
       <FoodPhotoCapture onFoodLogged={handleFoodLogged} />
 
       {/* Food Journal */}
       <FoodJournal refreshTrigger={journalRefresh} />
      </div>
    </div>
  );
}
