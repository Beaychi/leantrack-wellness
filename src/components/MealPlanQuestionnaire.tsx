import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Sparkles, ChefHat, DollarSign, Clock, ShoppingBag, Apple, ArrowRight, ArrowLeft, UtensilsCrossed } from "lucide-react";
import type { MealPreferences } from "@/lib/plan-generator";

export interface PlanAnswers {
  preferences: MealPreferences;
  mealTypes: string[];
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (answers: PlanAnswers) => void;
}

const ANSWERS_KEY = "leantrack_meal_prefs";

const DEFAULTS: PlanAnswers = {
  mealTypes: ["breakfast", "lunch", "dinner"],
  preferences: {
    dietPreference: "balanced",
    budgetLevel: "moderate",
    cookingSkill: "intermediate",
    foodSource: "cook",
    prepTime: "moderate",
  },
};

/** The last answers, so remaking a plan doesn't mean answering everything again. */
export const getPlanAnswers = (): PlanAnswers => {
  try {
    const saved = JSON.parse(localStorage.getItem(ANSWERS_KEY) || "{}");
    return {
      mealTypes: saved.mealTypes?.length ? saved.mealTypes : DEFAULTS.mealTypes,
      preferences: { ...DEFAULTS.preferences, ...saved.preferences },
    };
  } catch {
    return DEFAULTS;
  }
};

const MEALS_STEP = "mealTypes";

const STEPS = [
  {
    key: MEALS_STEP,
    title: "Which meals?",
    description: "Pick the meals you want planned",
    icon: UtensilsCrossed,
    options: [
      { value: "breakfast", label: "Breakfast", desc: "Morning" },
      { value: "lunch", label: "Lunch", desc: "Afternoon" },
      { value: "dinner", label: "Dinner", desc: "Evening" },
    ],
  },
  {
    key: "dietPreference",
    title: "Diet Preference",
    description: "What type of diet do you follow?",
    icon: Apple,
    options: [
      { value: "balanced", label: "Balanced", desc: "Mix of everything" },
      { value: "vegetarian", label: "Vegetarian", desc: "No meat" },
      { value: "vegan", label: "Vegan", desc: "No animal products" },
      { value: "keto", label: "Keto / Low-Carb", desc: "High fat, low carbs" },
      { value: "high-protein", label: "High Protein", desc: "Focus on protein" },
    ],
  },
  {
    key: "foodSource",
    title: "How do you get your food?",
    description: "This helps us tailor meal complexity",
    icon: ShoppingBag,
    options: [
      { value: "cook", label: "I cook my meals", desc: "Full kitchen access" },
      { value: "buy-some", label: "Mix of cooking & buying", desc: "Cook sometimes, buy sometimes" },
      { value: "buy-mostly", label: "I mostly buy food", desc: "Limited cooking (e.g. student)" },
    ],
  },
  {
    key: "cookingSkill",
    title: "Cooking Skill Level",
    description: "How comfortable are you in the kitchen?",
    icon: ChefHat,
    options: [
      { value: "beginner", label: "Beginner", desc: "Simple recipes only" },
      { value: "intermediate", label: "Intermediate", desc: "Can follow most recipes" },
      { value: "advanced", label: "Advanced", desc: "Comfortable with complex dishes" },
    ],
  },
  {
    key: "budgetLevel",
    title: "Budget Level",
    description: "What's your food budget like?",
    icon: DollarSign,
    options: [
      { value: "budget", label: "Budget-Friendly", desc: "Affordable, everyday ingredients" },
      { value: "moderate", label: "Moderate", desc: "Balance of cost and variety" },
      { value: "premium", label: "Premium", desc: "No budget constraints" },
    ],
  },
  {
    key: "prepTime",
    title: "Prep Time Preference",
    description: "How much time can you spend per meal?",
    icon: Clock,
    options: [
      { value: "quick", label: "Quick (<15 min)", desc: "Fast and simple meals" },
      { value: "moderate", label: "Moderate (15-30 min)", desc: "Reasonable prep time" },
      { value: "elaborate", label: "Elaborate (30+ min)", desc: "Full cooking sessions" },
    ],
  },
];

const optionClass = (selected: boolean) =>
  `flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
    selected ? "border-primary bg-primary/5" : "border-muted hover:border-primary/30"
  }`;

export function MealPlanQuestionnaire({ open, onOpenChange, onSubmit }: Props) {
  const [step, setStep] = useState(0);
  const [{ preferences, mealTypes }, setAnswers] = useState(getPlanAnswers);

  const current = STEPS[step];
  const StepIcon = current.icon;
  const isLast = step === STEPS.length - 1;

  const handleNext = () => {
    if (!isLast) {
      setStep(s => s + 1);
      return;
    }
    localStorage.setItem(ANSWERS_KEY, JSON.stringify({ preferences, mealTypes }));
    onSubmit({ preferences, mealTypes });
    setStep(0);
  };

  const handleBack = () => {
    if (step > 0) setStep(s => s - 1);
  };

  const handleChange = (value: string) => {
    setAnswers(prev => ({ ...prev, preferences: { ...prev.preferences, [current.key]: value } }));
  };

  const toggleMeal = (value: string) => {
    setAnswers(prev => ({
      ...prev,
      mealTypes: prev.mealTypes.includes(value) ? prev.mealTypes.filter(m => m !== value) : [...prev.mealTypes, value],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); setStep(0); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-full bg-primary/10">
              <StepIcon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">{current.title}</DialogTitle>
              <DialogDescription className="text-xs">{current.description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Progress dots */}
        <div className="flex justify-center gap-1.5 py-1">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? "w-6 bg-primary" : i < step ? "w-1.5 bg-primary/50" : "w-1.5 bg-muted"
              }`}
            />
          ))}
        </div>

        {current.key === MEALS_STEP ? (
          <div className="space-y-2">
            {current.options.map(opt => (
              <Label key={opt.value} htmlFor={`meal-${opt.value}`} className={optionClass(mealTypes.includes(opt.value))}>
                <Checkbox id={`meal-${opt.value}`} checked={mealTypes.includes(opt.value)} onCheckedChange={() => toggleMeal(opt.value)} />
                <div>
                  <p className="font-medium text-sm">{opt.label}</p>
                  <p className="text-xs text-muted-foreground">{opt.desc}</p>
                </div>
              </Label>
            ))}
          </div>
        ) : (
        <RadioGroup
          value={preferences[current.key as keyof MealPreferences]}
          onValueChange={handleChange}
          className="space-y-2"
        >
          {current.options.map(opt => (
            <Label key={opt.value} htmlFor={opt.value} className={optionClass(preferences[current.key as keyof MealPreferences] === opt.value)}>
              <RadioGroupItem value={opt.value} id={opt.value} />
              <div>
                <p className="font-medium text-sm">{opt.label}</p>
                <p className="text-xs text-muted-foreground">{opt.desc}</p>
              </div>
            </Label>
          ))}
        </RadioGroup>
        )}

        <div className="flex gap-2 pt-2">
          {step > 0 && (
            <Button variant="outline" onClick={handleBack} className="flex-1">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
          )}
          <Button onClick={handleNext} className="flex-1" disabled={mealTypes.length === 0}>
            {isLast ? (
              <>
                <Sparkles className="h-4 w-4 mr-1" /> Make my plan
              </>
            ) : (
              <>
                Next <ArrowRight className="h-4 w-4 ml-1" />
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
