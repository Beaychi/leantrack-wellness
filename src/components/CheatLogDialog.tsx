import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { logCheat } from "@/lib/storage";
import { CHEAT_RULES, customCheatId, getCustomCheatItems, resetsStreak } from "@/lib/violations";

export const CheatLogDialog = () => {
  const [open, setOpen] = useState(false);
  const [cheatType, setCheatType] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  const options = [
    ...CHEAT_RULES.map(({ id, label }) => ({ id, label })),
    ...getCustomCheatItems().map((item) => ({ id: customCheatId(item), label: item })),
  ];
  const resetting = options.filter((o) => resetsStreak(o.id));
  const others = options.filter((o) => !resetsStreak(o.id));
  const willReset = !!cheatType && resetsStreak(cheatType);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cheatType || !description.trim()) {
      toast.error("Choose what happened and add a detail");
      return;
    }
    const didReset = logCheat({ cheatType, description: description.trim(), notes, timestamp: new Date().toISOString() });
    toast(didReset ? "Logged. Your streak starts again from Day 1." : "Logged. Your streak is safe.");
    setCheatType("");
    setDescription("");
    setNotes("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive">
          <AlertCircle /> I cheated
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>I cheated</DialogTitle>
          <DialogDescription>Log it honestly and carry on. Your history is kept either way.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cheatType">What happened?</Label>
            <Select value={cheatType} onValueChange={setCheatType}>
              <SelectTrigger id="cheatType"><SelectValue placeholder="Choose one" /></SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectGroup>
                  <SelectLabel>Resets your streak</SelectLabel>
                  {resetting.map((o) => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel>Keeps your streak</SelectLabel>
                  {others.map((o) => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Details</Label>
            <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. A bottle of Coke" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">How will you get back on track? (optional)</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>
          {willReset && <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">This one takes your streak back to Day 1.</p>}
          <Button type="submit" variant={willReset ? "destructive" : "default"} className="w-full">{willReset ? "Log and reset streak" : "Log it"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
