import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import { logAlternativeMeal, markMealComplete } from "@/lib/storage";
import { toast } from "sonner";

interface MealLogDialogProps {
  mealId: string;
  onAlternativeLogged?: () => void;
}

export const MealLogDialog = ({ mealId, onAlternativeLogged }: MealLogDialogProps) => {
  const [open, setOpen] = useState(false);
  const [foodName, setFoodName] = useState("");
  const [foodType, setFoodType] = useState("");
  const [portion, setPortion] = useState("");
  const [calories, setCalories] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = () => {
    if (!foodName || !foodType) {
      toast.error("Please fill in required fields");
      return;
    }

    logAlternativeMeal({
      mealId,
      foodName,
      foodType,
      portion,
      calories: calories ? parseInt(calories) : undefined,
      notes,
      timestamp: new Date().toISOString()
    });

    // Also mark the meal as complete
    markMealComplete(mealId);

    toast.success("Alternative meal logged and marked complete! 📝");
    
    // Reset form
    setFoodName("");
    setFoodType("");
    setPortion("");
    setCalories("");
    setNotes("");
    setOpen(false);
    
    // Notify parent component
    onAlternativeLogged?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          I ate something else
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Log Alternative Meal</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="foodName">What did you eat? *</Label>
            <Input
              id="foodName"
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="e.g., Grilled chicken salad"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="foodType">Food Type *</Label>
            <Select value={foodType} onValueChange={setFoodType}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fruit">Fruit</SelectItem>
                <SelectItem value="vegetable">Vegetable</SelectItem>
                <SelectItem value="protein">Protein (Meat/Fish/Eggs)</SelectItem>
                <SelectItem value="grain">Grain/Carbs</SelectItem>
                <SelectItem value="beverage">Beverage</SelectItem>
                <SelectItem value="snack">Snack</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="portion">Portion Size</Label>
            <Input
              id="portion"
              value={portion}
              onChange={(e) => setPortion(e.target.value)}
              placeholder="e.g., 1 plate, 2 cups"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="calories">Estimated Calories</Label>
            <Input
              id="calories"
              type="number"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              placeholder="e.g., 350"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional details..."
              rows={3}
            />
          </div>

          <Button onClick={handleSubmit} className="w-full">
            Log Meal
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
