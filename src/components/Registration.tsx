import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronRight, ChevronLeft, User, Globe, ShieldAlert, Clock, Sparkles } from "lucide-react";
import {
  UserRegistration,
  getDefaultRegistration,
  saveRegistration,
  COMMON_ALLERGIES,
  COUNTRIES_BY_REGION,
} from "@/lib/registration";
import { saveStoredData } from "@/lib/storage";
import { motion, AnimatePresence } from "framer-motion";

interface RegistrationProps {
  onComplete: () => void;
}

const TOTAL_STEPS = 5;

export const Registration = ({ onComplete }: RegistrationProps) => {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<UserRegistration>(getDefaultRegistration());
  const [customAllergyInput, setCustomAllergyInput] = useState("");

  const canProceed = (): boolean => {
    switch (step) {
      case 0: return true; // Welcome
      case 1: return data.firstName.trim().length >= 2 && data.lastName.trim().length >= 2;
      case 2: return data.country.length > 0;
      case 3: return true; // Allergies are optional
      case 4: return true; // Schedule has defaults
      default: return false;
    }
  };

  const handleNext = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep(step + 1);
    } else {
      handleFinish();
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleFinish = () => {
    const finalData = { ...data, registrationCompleted: true };
    saveRegistration(finalData);

    // Also save to profile storage for backward compatibility
    const profileData = {
      fullName: `${data.firstName} ${data.lastName}`,
      age: "",
      gender: "",
      height: "",
      heightInches: "",
      heightUnit: "cm" as const,
      goalWeight: "",
      weightUnit: "kg" as const,
      avatar: null,
    };
    localStorage.setItem("leantrack_profile", JSON.stringify(profileData));

    // Save schedule data to main storage
    saveStoredData({
      onboardingCompleted: true,
      bedtime: data.schedule.bedTime,
      wakeupTime: data.schedule.wakeUpTime,
      mealReminders: {
        breakfast: data.schedule.breakfastTime,
        lunch: data.schedule.lunchTime,
        dinner: data.schedule.dinnerTime,
      },
    });

    onComplete();
  };

  const toggleAllergy = (id: string) => {
    setData(prev => ({
      ...prev,
      allergies: prev.allergies.includes(id)
        ? prev.allergies.filter(a => a !== id)
        : [...prev.allergies, id],
    }));
  };

  const addCustomAllergy = () => {
    const trimmed = customAllergyInput.trim();
    if (trimmed && !data.customAllergies.includes(trimmed)) {
      setData(prev => ({
        ...prev,
        customAllergies: [...prev.customAllergies, trimmed],
      }));
      setCustomAllergyInput("");
    }
  };

  const removeCustomAllergy = (allergy: string) => {
    setData(prev => ({
      ...prev,
      customAllergies: prev.customAllergies.filter(a => a !== allergy),
    }));
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="text-center space-y-6">
            <div className="inline-flex p-5 rounded-full bg-gradient-to-br from-primary to-accent">
              <Sparkles className="h-14 w-14 text-primary-foreground" />
            </div>
            <h2 className="text-3xl font-bold">Welcome to LeanTrack</h2>
            <p className="text-muted-foreground text-lg leading-relaxed max-w-md mx-auto">
              Let's set up your personalized wellness plan. We'll ask a few questions to create a meal schedule that's perfect for you.
            </p>
          </div>
        );

      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="inline-flex p-4 rounded-full bg-gradient-to-br from-primary to-accent mb-3">
                <User className="h-10 w-10 text-primary-foreground" />
              </div>
              <h2 className="text-2xl font-bold">What's your name?</h2>
              <p className="text-muted-foreground">So we can personalize your experience</p>
            </div>
            <div className="space-y-4">
              <div>
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  placeholder="Enter your first name"
                  value={data.firstName}
                  onChange={e => setData(prev => ({ ...prev, firstName: e.target.value }))}
                  maxLength={50}
                  autoFocus
                />
              </div>
              <div>
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  placeholder="Enter your last name"
                  value={data.lastName}
                  onChange={e => setData(prev => ({ ...prev, lastName: e.target.value }))}
                  maxLength={50}
                />
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="inline-flex p-4 rounded-full bg-gradient-to-br from-secondary to-primary mb-3">
                <Globe className="h-10 w-10 text-primary-foreground" />
              </div>
              <h2 className="text-2xl font-bold">Where are you from?</h2>
              <p className="text-muted-foreground">This helps us recommend meals from your cuisine</p>
            </div>
            <div>
              <Label>Country</Label>
              <Select value={data.country} onValueChange={v => setData(prev => ({ ...prev, country: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select your country" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {Object.entries(COUNTRIES_BY_REGION).map(([region, countries]) => (
                    <SelectGroup key={region}>
                      <SelectLabel className="font-bold text-primary">{region}</SelectLabel>
                      {countries.map(country => (
                        <SelectItem key={country} value={country}>{country}</SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {data.country && (
              <p className="text-sm text-muted-foreground text-center">
                🍽️ We'll create meals inspired by <span className="font-semibold text-foreground">{data.country}</span> cuisine
              </p>
            )}
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-4">
              <div className="inline-flex p-4 rounded-full bg-gradient-to-br from-destructive/80 to-secondary mb-3">
                <ShieldAlert className="h-10 w-10 text-primary-foreground" />
              </div>
              <h2 className="text-2xl font-bold">Any food allergies?</h2>
              <p className="text-muted-foreground">We'll exclude these from your meal plans</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {COMMON_ALLERGIES.map(allergy => (
                <button
                  key={allergy.id}
                  onClick={() => toggleAllergy(allergy.id)}
                  className={`p-3 rounded-xl text-left text-sm font-medium transition-all border-2 ${
                    data.allergies.includes(allergy.id)
                      ? 'border-destructive bg-destructive/10 text-destructive'
                      : 'border-border bg-card hover:border-muted-foreground/30'
                  }`}
                >
                  {allergy.label}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <Label>Other allergies or restrictions</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., coconut, okra..."
                  value={customAllergyInput}
                  onChange={e => setCustomAllergyInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addCustomAllergy()}
                />
                <Button variant="outline" onClick={addCustomAllergy} disabled={!customAllergyInput.trim()}>
                  Add
                </Button>
              </div>
              {data.customAllergies.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {data.customAllergies.map(allergy => (
                    <Badge
                      key={allergy}
                      variant="secondary"
                      className="cursor-pointer hover:bg-destructive/20"
                      onClick={() => removeCustomAllergy(allergy)}
                    >
                      {allergy} ✕
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center mb-4">
              <div className="inline-flex p-4 rounded-full bg-gradient-to-br from-accent to-secondary mb-3">
                <Clock className="h-10 w-10 text-primary-foreground" />
              </div>
              <h2 className="text-2xl font-bold">Your daily schedule</h2>
              <p className="text-muted-foreground">So we can plan meals around your day</p>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border bg-card">
              <div>
                <Label className="font-medium">Do you work outside?</Label>
                <p className="text-xs text-muted-foreground">This helps plan lunch timing</p>
              </div>
              <Switch
                checked={data.schedule.worksOutside}
                onCheckedChange={v => setData(prev => ({ ...prev, schedule: { ...prev.schedule, worksOutside: v } }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="wakeUp">⏰ Wake Up</Label>
                <Input id="wakeUp" type="time" value={data.schedule.wakeUpTime} onChange={e => setData(prev => ({ ...prev, schedule: { ...prev.schedule, wakeUpTime: e.target.value } }))} />
              </div>
              <div>
                <Label htmlFor="breakfast">🍳 Breakfast</Label>
                <Input id="breakfast" type="time" value={data.schedule.breakfastTime} onChange={e => setData(prev => ({ ...prev, schedule: { ...prev.schedule, breakfastTime: e.target.value } }))} />
              </div>
              {data.schedule.worksOutside && (
                <div>
                  <Label htmlFor="workStart">💼 Work Start</Label>
                  <Input id="workStart" type="time" value={data.schedule.workStartTime} onChange={e => setData(prev => ({ ...prev, schedule: { ...prev.schedule, workStartTime: e.target.value } }))} />
                </div>
              )}
              <div>
                <Label htmlFor="lunch">🥗 Lunch</Label>
                <Input id="lunch" type="time" value={data.schedule.lunchTime} onChange={e => setData(prev => ({ ...prev, schedule: { ...prev.schedule, lunchTime: e.target.value } }))} />
              </div>
              {data.schedule.worksOutside && (
                <div>
                  <Label htmlFor="workEnd">🏠 Work End</Label>
                  <Input id="workEnd" type="time" value={data.schedule.workEndTime} onChange={e => setData(prev => ({ ...prev, schedule: { ...prev.schedule, workEndTime: e.target.value } }))} />
                </div>
              )}
              <div>
                <Label htmlFor="dinner">🍽️ Dinner</Label>
                <Input id="dinner" type="time" value={data.schedule.dinnerTime} onChange={e => setData(prev => ({ ...prev, schedule: { ...prev.schedule, dinnerTime: e.target.value } }))} />
              </div>
              <div>
                <Label htmlFor="bedTime">🌙 Bedtime</Label>
                <Input id="bedTime" type="time" value={data.schedule.bedTime} onChange={e => setData(prev => ({ ...prev, schedule: { ...prev.schedule, bedTime: e.target.value } }))} />
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isLastStep = step === TOTAL_STEPS - 1;

  return (
    <div className="fixed inset-0 bg-background z-50 flex items-center justify-center p-4 overflow-y-auto">
      <Card className="w-full max-w-lg my-auto">
        <CardContent className="p-6 sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>

          {/* Progress dots */}
          <div className="flex justify-center gap-2 my-6">
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
              <div
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx === step
                    ? "w-8 bg-primary"
                    : idx < step
                    ? "w-2 bg-success"
                    : "w-2 bg-muted"
                }`}
              />
            ))}
          </div>

          {/* Navigation */}
          <div className="flex gap-3">
            {step > 0 && (
              <Button variant="outline" onClick={handleBack} className="flex-1">
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
            )}
            <Button
              onClick={handleNext}
              className="flex-1"
              size="lg"
              disabled={!canProceed()}
            >
              {isLastStep ? "🚀 Let's Go!" : "Next"}
              {!isLastStep && <ChevronRight className="ml-1 h-5 w-5" />}
            </Button>
          </div>

          {step === 0 && (
            <Button
              onClick={() => {
                const defaultData = getDefaultRegistration();
                defaultData.registrationCompleted = true;
                saveRegistration(defaultData);
                saveStoredData({ onboardingCompleted: true });
                onComplete();
              }}
              variant="ghost"
              className="w-full mt-2"
              size="sm"
            >
              Skip for now
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
