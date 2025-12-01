import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { MealCard } from "@/components/MealCard";
import { dietPlan } from "@/lib/dietPlan";

export default function Meals() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDay, setSelectedDay] = useState("1");

  const filteredMeals = dietPlan
    .find((d) => d.day === parseInt(selectedDay))
    ?.meals.filter((meal) =>
      meal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      meal.description.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const currentDayPlan = dietPlan.find((d) => d.day === parseInt(selectedDay));

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      <div className="bg-gradient-to-br from-secondary via-secondary to-primary text-white p-6 rounded-b-3xl mb-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">Meal Plans</h1>
          <p className="text-white/90">7-day rotating Nigerian diet plan</p>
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
        <Tabs value={selectedDay} onValueChange={setSelectedDay}>
          <TabsList className="w-full grid grid-cols-7 mb-6">
            {dietPlan.map((day) => (
              <TabsTrigger key={day.day} value={day.day.toString()}>
                D{day.day}
              </TabsTrigger>
            ))}
          </TabsList>

          {dietPlan.map((day) => (
            <TabsContent key={day.day} value={day.day.toString()}>
              <div className="space-y-6">
                {/* Day Info Card */}
                <Card className="bg-gradient-to-r from-muted/50 to-muted/30">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-lg">Day {day.day}</h3>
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
        <Card className="bg-gradient-to-br from-accent/20 to-primary/20 border-accent/50">
          <CardContent className="p-4 text-center">
            <div className="text-3xl mb-2">💧</div>
            <h3 className="font-semibold mb-1">Don't Forget Water!</h3>
            <p className="text-sm text-muted-foreground">
              Aim for {currentDayPlan?.waterIntake} throughout the day
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
