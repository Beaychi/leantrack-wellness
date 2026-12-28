import { useState } from "react";
import { NotebookPen, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FoodEntryDialog } from "@/components/FoodEntryDialog";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStored } from "@/hooks/use-stored";
import { dateKey, parseKey, shiftKey, todayKey } from "@/lib/date";
import { deleteJournalEntry, getJournal, type JournalEntry } from "@/lib/food-journal";
import { formatTimeOfDay } from "@/lib/workout-metrics";

const DAYS_SHOWN = 14;

const dayLabel = (key: string) =>
  key === todayKey() ? "Today"
    : key === shiftKey(todayKey(), -1) ? "Yesterday"
      : parseKey(key).toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" });

/** Everything logged outside the meal plan, newest first. Kept on this device. */
export const FoodJournal = () => {
  const entries = useStored(getJournal);
  const [showAll, setShowAll] = useState(false);
  const [deleting, setDeleting] = useState<JournalEntry | null>(null);

  const days = new Map<string, JournalEntry[]>();
  entries.forEach((e) => {
    const key = dateKey(new Date(e.createdAt));
    days.set(key, [...(days.get(key) ?? []), e]);
  });
  const visible = [...days].slice(0, showAll ? undefined : DAYS_SHOWN);

  return (
    <div className="space-y-6">
      <FoodEntryDialog trigger={<Button size="lg" className="w-full"><Plus /> Log food</Button>} />

      {entries.length === 0 && (
        <Card className="flex flex-col items-center gap-2 border-dashed p-8 text-center">
          <NotebookPen className="h-9 w-9 text-muted-foreground" />
          <p className="font-semibold">Nothing logged yet</p>
          <p className="text-sm text-muted-foreground">Snacks and meals outside your plan go here and count towards today's calories.</p>
        </Card>
      )}

      {visible.map(([key, list]) => (
        <Section key={key} title={dayLabel(key)} action={<span className="text-sm text-muted-foreground">{list.reduce((sum, e) => sum + e.calories, 0)} kcal</span>}>
          <Card className="divide-y">
            {list.map((e) => (
              <div key={e.id} className="flex items-center gap-3 p-3">
                {e.photo ? (
                  <img src={e.photo} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                ) : (
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-secondary/10 text-secondary"><UtensilsCrossed className="h-5 w-5" /></span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold leading-snug">{e.foodName}</div>
                  <div className="text-xs text-muted-foreground">
                    {[formatTimeOfDay(new Date(e.createdAt).getTime()), e.portion, `${e.calories} kcal`].filter(Boolean).join(" · ")}
                  </div>
                  <div className="text-xs text-muted-foreground">P {e.protein} g · C {e.carbs} g · F {e.fats} g</div>
                  {e.notes && <div className="mt-1 text-xs">{e.notes}</div>}
                </div>
                <button aria-label={`Delete ${e.foodName}`} onClick={() => setDeleting(e)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </Card>
        </Section>
      ))}

      {days.size > DAYS_SHOWN && !showAll && <Button variant="outline" className="w-full" onClick={() => setShowAll(true)}>Show older days</Button>}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this entry?"
        description={`${deleting?.foodName ?? "It"} will be removed from your journal and your calories.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => {
          deleteJournalEntry(deleting.id);
          setDeleting(null);
          toast("Entry deleted");
        }}
      />
    </div>
  );
};
