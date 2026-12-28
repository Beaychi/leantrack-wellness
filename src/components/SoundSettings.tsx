import { Volume2 } from "lucide-react";
import { Row } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStored } from "@/hooks/use-stored";
import { SOUND_OPTIONS, playSound } from "@/lib/sounds";
import { getDefaultData, getStoredData, saveStoredData, type SoundSettings as Sounds } from "@/lib/storage";

const TYPES: { key: keyof Sounds; label: string }[] = [
  { key: "wakeup", label: "Wake up" },
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
  { key: "bedtime", label: "Bedtime" },
  { key: "movement", label: "Movement breaks" },
  { key: "exercise", label: "Workout finished" },
];

/** Choosing a tone plays it. */
export const SoundSettings = () => {
  const { soundSettings } = useStored(getStoredData) ?? getDefaultData();

  const choose = (key: keyof Sounds, sound: string) => {
    saveStoredData({ soundSettings: { ...soundSettings, [key]: sound } });
    playSound(sound);
  };

  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="outline" className="w-32"><Volume2 /> Choose</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-sm overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Sounds</DialogTitle>
          <DialogDescription>Pick a tone for each one. You'll hear it as you choose.</DialogDescription>
        </DialogHeader>
        <div className="divide-y">
          {TYPES.map(({ key, label }) => (
            <Row key={key} label={label} htmlFor={`sound-${key}`}>
              <Select value={soundSettings[key]} onValueChange={(v) => choose(key, v)}>
                <SelectTrigger id={`sound-${key}`} className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>{SOUND_OPTIONS.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent>
              </Select>
            </Row>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
