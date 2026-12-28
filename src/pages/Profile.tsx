import { useRef, useState } from "react";
import { Camera, Pencil, Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { AllergyPicker } from "@/components/AllergyPicker";
import { CountrySelect } from "@/components/CountrySelect";
import { EmailReports } from "@/components/EmailReports";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Row, Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStored } from "@/hooks/use-stored";
import { compressImage } from "@/lib/image";
import { formatHeight, getHeightCm, getProfile, saveProfile, type UserProfile } from "@/lib/profile";
import { syncPush } from "@/lib/push-notifications";
import { COMMON_ALLERGIES, getDefaultRegistration, getRegistration, saveRegistration } from "@/lib/registration";
import { getDefaultData, getGoalWeight, getStoredData, saveStoredData, setGoalWeight } from "@/lib/storage";
import { isRealisticWeight, type WeightUnit } from "@/lib/weight";

const STORAGE_FULL = "This device's storage is full, so that couldn't be saved.";

const DetailsDialog = () => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<UserProfile>(getProfile);
  const set = (values: Partial<UserProfile>) => setForm((f) => ({ ...f, ...values }));

  const change = (next: boolean) => {
    if (next) {
      // The goal can also be changed on Progress, which is the copy that counts.
      const goal = getGoalWeight();
      setForm({ ...getProfile(), goalWeight: goal.weight ? String(goal.weight) : "", weightUnit: goal.unit });
    }
    setOpen(next);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const next = { ...form, fullName: form.fullName.trim() };
    if (next.age && !(Number(next.age) >= 10 && Number(next.age) <= 120)) return toast.error("Please check your age");
    if (next.height && !getHeightCm(next)) return toast.error("Please check your height and its unit");
    if (next.goalWeight && !isRealisticWeight(Number(next.goalWeight), next.weightUnit)) return toast.error("Please check your goal weight and its unit");
    if (!saveProfile(next)) return toast.error(STORAGE_FULL);
    if (next.goalWeight) setGoalWeight(Number(next.goalWeight), next.weightUnit);
    setOpen(false);
    toast.success("Profile saved");
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild><Button variant="ghost" size="sm" className="text-primary"><Pencil /> Edit</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Your details</DialogTitle>
          <DialogDescription>Used for your BMI and calorie estimates. Kept on this device.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" autoComplete="name" value={form.fullName} onChange={(e) => set({ fullName: e.target.value })} maxLength={100} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="age">Age</Label>
              <Input id="age" type="number" inputMode="numeric" value={form.age} onChange={(e) => set({ age: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gender">Gender</Label>
              <Select value={form.gender} onValueChange={(gender) => set({ gender })}>
                <SelectTrigger id="gender"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{["Male", "Female", "Other", "Prefer not to say"].map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="height">Height</Label>
            <div className="flex gap-2">
              <Input id="height" type="number" inputMode="decimal" placeholder={form.heightUnit === "ft" ? "Feet" : "cm"} value={form.height} onChange={(e) => set({ height: e.target.value })} className="min-w-0 flex-1" />
              {form.heightUnit === "ft" && <Input type="number" inputMode="numeric" aria-label="Inches" placeholder="Inches" value={form.heightInches} onChange={(e) => set({ heightInches: e.target.value })} className="min-w-0 flex-1" />}
              <Select value={form.heightUnit} onValueChange={(heightUnit: "cm" | "ft") => set({ heightUnit, height: "", heightInches: "" })}>
                <SelectTrigger className="w-24" aria-label="Height unit"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="cm">cm</SelectItem><SelectItem value="ft">ft/in</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="goalWeight">Goal weight</Label>
            <div className="flex gap-2">
              <Input id="goalWeight" type="number" inputMode="decimal" step="0.1" value={form.goalWeight} onChange={(e) => set({ goalWeight: e.target.value })} className="min-w-0 flex-1" />
              <Select value={form.weightUnit} onValueChange={(weightUnit: WeightUnit) => set({ weightUnit })}>
                <SelectTrigger className="w-24" aria-label="Weight unit"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="kg">kg</SelectItem><SelectItem value="lbs">lbs</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <Button type="submit" className="w-full">Save</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const FoodDialog = () => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => getRegistration() ?? getDefaultRegistration());

  const change = (next: boolean) => {
    if (next) setForm(getRegistration() ?? getDefaultRegistration());
    setOpen(next);
  };

  const save = () => {
    saveRegistration({ ...form, registrationCompleted: true });
    window.dispatchEvent(new CustomEvent("profileUpdated"));
    setOpen(false);
    toast.success("Saved. Make a new plan in Meals to use it.");
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild><Button variant="ghost" size="sm" className="text-primary"><Pencil /> Edit</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Food and allergies</DialogTitle>
          <DialogDescription>Your meal plan follows this. Meals with something you avoid are flagged.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="country">Country</Label>
            <CountrySelect id="country" value={form.country} onChange={(country) => setForm({ ...form, country })} />
          </div>
          <AllergyPicker selected={form.allergies} custom={form.customAllergies} onChange={(allergies, customAllergies) => setForm({ ...form, allergies, customAllergies })} />
          <Button className="w-full" onClick={save}>Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-4 py-3 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="text-right font-semibold">{value || "Not set"}</span>
  </div>
);

export default function Profile() {
  const profile = useStored(getProfile);
  const registration = useStored(getRegistration);
  const goal = useStored(getGoalWeight);
  const settings = useStored(getStoredData) ?? getDefaultData();
  const photoInput = useRef<HTMLInputElement>(null);

  const changePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (!saveProfile({ ...getProfile(), avatar: await compressImage(file, 256, 0.85) })) toast.error(STORAGE_FULL);
    } catch {
      toast.error("That file couldn't be opened as a photo");
    }
  };

  const changeTime = (key: "wakeupTime" | "bedtime", value: string) => {
    if (value) saveStoredData({ [key]: value });
  };

  const initials = profile.fullName.split(" ").filter(Boolean).map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
  const avoids = [
    ...(registration?.allergies ?? []).map((id) => COMMON_ALLERGIES.find((a) => a.id === id)?.label ?? id),
    ...(registration?.customAllergies ?? []),
  ];

  return (
    <>
      <PageHeader
        title={profile.fullName || "Your profile"}
        subtitle={[profile.age && `${profile.age} years`, registration?.country].filter(Boolean).join(" · ") || "Add your details below"}
        leading={
          <button onClick={() => photoInput.current?.click()} aria-label="Change photo" className="relative h-16 w-16 shrink-0">
            <span className="grid h-full w-full place-items-center overflow-hidden rounded-full border-2 border-white/40 bg-white/15 text-xl font-bold">
              {profile.avatar ? <img src={profile.avatar} alt="" className="h-full w-full object-cover" /> : initials}
            </span>
            <span className="absolute -bottom-0.5 -right-0.5 grid h-6 w-6 place-items-center rounded-full bg-secondary text-secondary-foreground"><Camera className="h-3.5 w-3.5" /></span>
          </button>
        }
        action={
          <Link to="/settings" aria-label="Settings" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 hover:bg-white/25 md:hidden">
            <Settings className="h-5 w-5" />
          </Link>
        }
      />
      <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={changePhoto} aria-label="Profile photo" />

      <PageBody className="grid items-start gap-6 space-y-0 lg:grid-cols-2">
        <Section title="Your details" action={<DetailsDialog />}>
          <Card className="divide-y px-4">
            <Fact label="Age" value={profile.age} />
            <Fact label="Gender" value={profile.gender} />
            <Fact label="Height" value={formatHeight(profile)} />
            <Fact label="Goal weight" value={goal.weight ? `${goal.weight} ${goal.unit}` : ""} />
          </Card>
        </Section>

        <Section title="Food and allergies" action={<FoodDialog />}>
          <Card className="divide-y px-4">
            <Fact label="Country" value={registration?.country ?? ""} />
            <Fact label="You avoid" value={avoids.join(", ") || "Nothing"} />
          </Card>
        </Section>

        <Section title="Sleep">
          <Card className="divide-y px-4 py-1">
            <Row label="Wake up" htmlFor="wakeup">
              <Input id="wakeup" type="time" className="w-32" value={settings.wakeupTime} onChange={(e) => changeTime("wakeupTime", e.target.value)} onBlur={() => syncPush()} />
            </Row>
            <Row label="Bedtime" hint="We'll remind you to wind down" htmlFor="bedtime">
              <Input id="bedtime" type="time" className="w-32" value={settings.bedtime} onChange={(e) => changeTime("bedtime", e.target.value)} onBlur={() => syncPush()} />
            </Row>
          </Card>
        </Section>

        <Section title="Email reports"><EmailReports /></Section>
      </PageBody>
    </>
  );
}
