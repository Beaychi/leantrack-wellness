import {
  Activity, Armchair, Bike, ChevronsUp, Dumbbell, Footprints, PersonStanding, StretchHorizontal, Wind, Zap,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  walking: Footprints,
  jogging: Wind,
  skipping: Zap,
  stairs: ChevronsUp,
  cycling: Bike,
  planks: Activity,
  "bodyweight-squats": Dumbbell,
  lunges: PersonStanding,
  "desk-stretch": StretchHorizontal,
  "chair-sit-stand": Armchair,
};

export const exerciseIcon = (id: string): LucideIcon => ICONS[id] ?? Dumbbell;
