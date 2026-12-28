import { AlertTriangle, ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { findBlocked } from "@/lib/local-plan";
import { getAllergyKeywords, getMealPlan } from "@/lib/meal-plan";
import { getCurrentDayNumber, getDefaultData, getStoredData } from "@/lib/storage";

export default function RecipeDetails() {
  const { mealId } = useParams();
  const navigate = useNavigate();
  const day = getMealPlan()?.plan.find((d) => d.meals.some((m) => m.id === mealId));
  const locked = !!day && day.day > getCurrentDayNumber((getStoredData() ?? getDefaultData()).startDate);
  const meal = locked ? undefined : day?.meals.find((m) => m.id === mealId);
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/meals", { replace: true }));

  const back = (
    <button onClick={goBack} aria-label="Back" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25">
      <ArrowLeft className="h-5 w-5" />
    </button>
  );

  if (!meal) {
    return (
      <>
        <PageHeader tone="secondary" title="Recipe" leading={back} />
        <PageBody>
          <p className="text-muted-foreground">{locked ? `This meal opens on day ${day.day} of your plan.` : "This meal isn't in your current plan any more."}</p>
          <Button onClick={() => navigate("/meals")}>Go to meals</Button>
        </PageBody>
      </>
    );
  }

  const allergens = findBlocked(meal, getAllergyKeywords());
  const n = meal.nutritionalInfo;

  return (
    <>
      <PageHeader tone="secondary" title={<span className="whitespace-normal">{meal.name}</span>} subtitle={meal.description} leading={back} />
      <PageBody>
        {allergens.length > 0 && (
          <p role="alert" className="flex gap-2 rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>May contain something you avoid: <strong>{allergens.join(", ")}</strong>.</span>
          </p>
        )}
        <Card className="grid grid-cols-4 divide-x py-4 text-center">
          {[["kcal", n.calories], ["Protein", n.protein], ["Carbs", n.carbs], ["Fats", n.fats]].map(([label, value]) => (
            <div key={label}>
              <div className="text-lg font-bold">{value}</div>
              <div className="text-xs text-muted-foreground">{label}</div>
            </div>
          ))}
        </Card>
        <div className="grid items-start gap-6 md:grid-cols-[2fr_3fr]">
          <Section title="Ingredients">
            <Card className="divide-y px-4">
              {meal.ingredients.map((item, i) => <div key={i} className="py-2.5 text-sm">{item}</div>)}
            </Card>
          </Section>
          <Section title="Steps">
            <ol className="space-y-3">
              {meal.instructions.map((step, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-secondary/10 font-bold text-secondary">{i + 1}</span>
                  <span className="pt-1">{step}</span>
                </li>
              ))}
            </ol>
            <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
              Go easy on the oil, add extra vegetables where you can, and eat slowly.
            </p>
          </Section>
        </div>
      </PageBody>
    </>
  );
}
