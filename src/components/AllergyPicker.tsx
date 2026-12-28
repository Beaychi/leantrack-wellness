import { useState } from "react";
import { Banana, Bean, Beef, Bird, Carrot, Egg, Fish, Flame, Milk, Nut, Plus, Shell, Wheat, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COMMON_ALLERGIES } from "@/lib/registration";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  fish: Fish, dairy: Milk, eggs: Egg, nuts: Nut, gluten: Wheat, soy: Bean, shellfish: Shell,
  "red-meat": Beef, poultry: Bird, spicy: Flame, plantain: Banana, yam: Carrot,
};

interface AllergyPickerProps {
  selected: string[];
  custom: string[];
  onChange: (selected: string[], custom: string[]) => void;
}

/** Shared by setup and Profile, so the two can't drift apart. */
export const AllergyPicker = ({ selected, custom, onChange }: AllergyPickerProps) => {
  const [input, setInput] = useState("");

  const add = () => {
    const item = input.trim();
    if (item && !custom.some((c) => c.toLowerCase() === item.toLowerCase())) onChange(selected, [...custom, item]);
    setInput("");
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {COMMON_ALLERGIES.map(({ id, label }) => {
          const Icon = ICONS[id];
          const on = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? selected.filter((a) => a !== id) : [...selected, id], custom)}
              className={cn(
                "flex items-center gap-2 rounded-xl border-2 p-2.5 text-left text-sm font-medium transition-colors",
                on ? "border-destructive bg-destructive/10 text-destructive" : "border-border bg-card hover:border-muted-foreground/30",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" /> {label}
            </button>
          );
        })}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="other-allergy">Anything else you avoid</Label>
        <div className="flex gap-2">
          <Input
            id="other-allergy" placeholder="e.g. coconut, okra" value={input} maxLength={40}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          />
          <Button type="button" variant="outline" size="icon" aria-label="Add" onClick={add} disabled={!input.trim()}><Plus /></Button>
        </div>
        {custom.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {custom.map((item) => (
              <button
                key={item} type="button" aria-label={`Remove ${item}`} onClick={() => onChange(selected, custom.filter((c) => c !== item))}
                className="flex items-center gap-1 rounded-full bg-destructive/10 px-3 py-1 text-sm text-destructive"
              >
                {item} <X className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
