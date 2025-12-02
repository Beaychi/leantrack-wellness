import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Clock, ChefHat } from "lucide-react";
import { Meal } from "@/lib/dietPlan";
import { markMealComplete, isMealComplete } from "@/lib/storage";
import { MealLogDialog } from "./MealLogDialog";
import { toast } from "sonner";

interface MealCardProps {
  meal: Meal;
}

export const MealCard = ({ meal }: MealCardProps) => {
  const navigate = useNavigate();
  const [completed, setCompleted] = useState(isMealComplete(meal.id));

  const handleComplete = () => {
    if (!completed) {
      markMealComplete(meal.id);
      setCompleted(true);
      toast.success(`${meal.name} marked complete! 🎉`);
    }
  };

  const getMealIcon = (type: string) => {
    switch (type) {
      case 'meal1':
        return '☀️';
      case 'meal2':
        return '🌙';
      default:
        return '🍽️';
    }
  };

  return (
    <Card className={`transition-all duration-300 hover:shadow-md ${completed ? 'opacity-60' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getMealIcon(meal.type)}</span>
            <div>
              <h3 className="font-semibold text-foreground">{meal.name}</h3>
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <Clock className="h-3 w-3" />
                <span>{meal.time}</span>
              </div>
            </div>
          </div>
          {completed && (
            <div className="flex items-center gap-1 text-success text-sm font-medium">
              <Check className="h-4 w-4" />
              Done
            </div>
          )}
        </div>

        <p className="text-sm text-muted-foreground mb-3">{meal.description}</p>

        <div className="space-y-2">
          <Button
            onClick={() => navigate(`/recipe/${meal.id}`)}
            size="sm"
            variant="outline"
            className="w-full"
          >
            <ChefHat className="h-4 w-4 mr-2" />
            View Recipe
          </Button>

          {!completed && (
            <>
              <Button
                onClick={handleComplete}
                size="sm"
                className="w-full"
              >
                <Check className="h-4 w-4 mr-2" />
                Mark Complete
              </Button>
              <MealLogDialog mealId={meal.id} />
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
