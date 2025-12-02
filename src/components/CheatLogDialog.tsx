import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle } from "lucide-react";
import { logCheat } from "@/lib/storage";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const CheatLogDialog = () => {
  const [open, setOpen] = useState(false);
  const [cheatType, setCheatType] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = () => {
    if (!cheatType || !description) {
      toast.error("Please fill in required fields");
      return;
    }

    const shouldReset = logCheat({
      cheatType,
      description,
      notes,
      timestamp: new Date().toISOString()
    });

    if (shouldReset) {
      toast.error("⚠️ Streak reset! Major violation detected. Let's start fresh!", {
        duration: 5000
      });
    } else {
      toast.warning("⚠️ Cheat logged. Stay strong and get back on track!", {
        duration: 4000
      });
    }

    // Reset form
    setCheatType("");
    setDescription("");
    setNotes("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm" className="w-full">
          <AlertCircle className="h-4 w-4 mr-2" />
          I cheated
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Log Cheat/Violation</DialogTitle>
        </DialogHeader>
        
        <Alert variant="destructive" className="my-4">
          <AlertDescription>
            Certain violations (sugary drinks, alcohol, bread, peanuts) will reset your streak to Day 1.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cheatType">What did you do? *</Label>
            <Select value={cheatType} onValueChange={setCheatType}>
              <SelectTrigger>
                <SelectValue placeholder="Select violation type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sugary-drink">Sugary Drink/Soda (RESETS STREAK)</SelectItem>
                <SelectItem value="alcohol">Alcohol (RESETS STREAK)</SelectItem>
                <SelectItem value="bread">Bread (RESETS STREAK)</SelectItem>
                <SelectItem value="peanuts">Peanuts (RESETS STREAK)</SelectItem>
                <SelectItem value="excess-oil">Used Too Much Oil</SelectItem>
                <SelectItem value="large-portion">Ate Large Portion</SelectItem>
                <SelectItem value="skipped-meal">Skipped Planned Meal</SelectItem>
                <SelectItem value="late-eating">Ate Too Late</SelectItem>
                <SelectItem value="other">Other Violation</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Details *</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Had a bottle of Coke"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">How do you plan to get back on track?</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., I'll drink more water and focus on my next meal..."
              rows={3}
            />
          </div>

          <Button onClick={handleSubmit} variant="destructive" className="w-full">
            Log Violation
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
