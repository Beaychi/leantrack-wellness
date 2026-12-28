import { useRef, useState } from "react";
import { AlertTriangle, Camera, Loader2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addJournalEntry } from "@/lib/food-journal";
import { analyzeFood } from "@/lib/food-scan";
import { compressImage, shrinkDataUrl } from "@/lib/image";
import { logAlternativeMeal, logCheat, markMealComplete } from "@/lib/storage";
import { detectViolation } from "@/lib/violations";

interface FoodEntryDialogProps {
  /** Set when this replaces a planned meal; otherwise it goes in the journal */
  mealId?: string;
  trigger: React.ReactNode;
}

const EMPTY = { name: "", portion: "", calories: "", protein: "", carbs: "", fats: "", notes: "" };
type Form = typeof EMPTY;

const NUMBERS: { key: keyof Form; label: string }[] = [
  { key: "calories", label: "Calories" },
  { key: "protein", label: "Protein (g)" },
  { key: "carbs", label: "Carbs (g)" },
  { key: "fats", label: "Fats (g)" },
];

const FOOD_TYPES: [string, RegExp][] = [
  ["fruit", /fruit|apple|banana|orange|pawpaw|mango|watermelon|pineapple/],
  ["vegetable", /vegetable|salad|spinach|ugu|okra|cabbage|cucumber/],
  ["protein", /chicken|beef|fish|egg|meat|turkey|beans|moi ?moi|akara/],
  ["grain", /rice|bread|pasta|noodle|oat|yam|plantain|garri|eba|fufu|amala|potato/],
  ["beverage", /drink|juice|water|coffee|tea|smoothie/],
];
const guessFoodType = (name: string) => FOOD_TYPES.find(([, words]) => words.test(name.toLowerCase()))?.[0] ?? "other";

const amount = (v: string) => Math.max(0, Math.round(Number(v) || 0));

/** One form for everything eaten outside the plan: type it in, or start from a photo. */
export const FoodEntryDialog = ({ mealId, trigger }: FoodEntryDialogProps) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [photo, setPhoto] = useState("");
  const [scanning, setScanning] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  // Closing the dialog mid-scan must not fill in the next entry.
  const session = useRef(0);

  const set = (values: Partial<Form>) => setForm((f) => ({ ...f, ...values }));
  const violation = mealId ? detectViolation(form.name) : null;

  const change = (next: boolean) => {
    session.current++;
    setOpen(next);
    setForm(EMPTY);
    setPhoto("");
    setScanning(false);
  };

  const choosePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setPhoto(await compressImage(file, 1024, 0.8));
    } catch {
      toast.error("That file couldn't be opened as a photo");
    }
  };

  const scan = async () => {
    const current = session.current;
    setScanning(true);
    const result = await analyzeFood(photo);
    if (current !== session.current) return;
    setScanning(false);
    if (!result) {
      toast.error("The photo scanner isn't available right now. You can fill in the details yourself.");
      return;
    }
    set({
      name: result.food_name,
      portion: result.portion_size,
      calories: String(result.calories),
      protein: String(result.protein),
      carbs: String(result.carbs),
      fats: String(result.fats),
      notes: result.description,
    });
    toast.success("Scanned. These are estimates, so check them before saving.");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      toast.error("What did you eat?");
      return;
    }
    const nutrition = { calories: amount(form.calories), protein: amount(form.protein), carbs: amount(form.carbs), fats: amount(form.fats) };
    const portion = form.portion.trim() || undefined;
    const notes = form.notes.trim() || undefined;

    if (violation) {
      const didReset = logCheat({ cheatType: violation.id, description: name, notes: notes ?? "", timestamp: new Date().toISOString() });
      toast(didReset ? "Logged. Your streak starts again from Day 1." : "Logged.");
    } else if (mealId) {
      logAlternativeMeal({ mealId, foodName: name, foodType: guessFoodType(name), portion, ...nutrition, notes, timestamp: new Date().toISOString() });
      markMealComplete(mealId);
      toast.success("Meal logged");
    } else {
      const small = photo ? await shrinkDataUrl(photo, 480).catch(() => undefined) : undefined;
      if (!addJournalEntry({ foodName: name, portion, ...nutrition, notes, photo: small })) {
        toast.error("This device's storage is full, so the entry couldn't be saved.");
        return;
      }
      toast.success("Added to your journal");
    }
    change(false);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mealId ? "I ate something else" : "Log food"}</DialogTitle>
          <DialogDescription>Type it in, or start from a photo.</DialogDescription>
        </DialogHeader>

        {/* No `capture`: phones then offer both the camera and the gallery */}
        <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={choosePhoto} aria-label="Food photo" />
        {photo ? (
          <div className="flex items-center gap-3">
            <div className="relative shrink-0">
              <img src={photo} alt="Your food" className="h-20 w-20 rounded-xl object-cover" />
              <button onClick={() => setPhoto("")} aria-label="Remove photo" className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-foreground text-background">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-1">
              <Button type="button" variant="outline" className="w-full" onClick={scan} disabled={scanning}>
                {scanning ? <Loader2 className="animate-spin" /> : <Sparkles />} {scanning ? "Scanning…" : "Fill in with AI"}
              </Button>
              <p className="text-xs text-muted-foreground">Sends this photo to the AI scanner.</p>
            </div>
          </div>
        ) : (
          <Button type="button" variant="outline" className="h-12 w-full border-dashed" onClick={() => fileInput.current?.click()}>
            <Camera /> Add a photo
          </Button>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="foodName">What did you eat?</Label>
            <Input id="foodName" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Grilled chicken salad" maxLength={120} />
          </div>
          {violation && (
            <p role="alert" className="flex gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span><strong>{violation.label}</strong> is on your "I cheated" list, so saving this resets your streak.</span>
            </p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="portion">Portion (optional)</Label>
            <Input id="portion" value={form.portion} onChange={(e) => set({ portion: e.target.value })} placeholder="e.g. 1 plate" maxLength={60} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {NUMBERS.map(({ key, label }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={key}>{label}</Label>
                <Input id={key} type="number" inputMode="numeric" min={0} max={9999} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} placeholder="0" />
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="food-notes">Notes (optional)</Label>
            <Textarea id="food-notes" value={form.notes} onChange={(e) => set({ notes: e.target.value })} rows={2} />
          </div>
          <Button type="submit" className="w-full" variant={violation ? "destructive" : "default"} disabled={scanning}>
            {violation ? "Log and reset streak" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
