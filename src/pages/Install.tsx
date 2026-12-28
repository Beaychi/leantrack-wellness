import { Bell, Check, Download, Smartphone, Wifi } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isIOS, promptInstall, useInstall } from "@/lib/install";

const REASONS = [
  { icon: Smartphone, title: "Opens full screen", text: "Like any other app on your phone" },
  { icon: Bell, title: "Notifications", text: "Reminders and live workout updates. On iPhone they only work from the home screen" },
  { icon: Wifi, title: "Works offline", text: "Your plan and progress are on your phone" },
];

const STEPS = {
  ios: ["In Safari, tap the Share button", "Scroll down and tap Add to Home Screen", "Tap Add, then open LeanTrack from your home screen"],
  other: ["Open your browser's menu (⋮)", "Tap Install app or Add to Home screen", "Confirm, then open LeanTrack from your home screen"],
};

export default function Install() {
  const navigate = useNavigate();
  const { prompt, installed } = useInstall();

  return (
    <>
      <PageHeader title="Install LeanTrack" subtitle="Free, and takes a few seconds" />
      <PageBody>
        {installed ? (
          <Card className="space-y-3 p-6 text-center">
            <Check className="mx-auto h-10 w-10 text-success" />
            <p className="font-semibold">LeanTrack is installed on this device.</p>
            <Button onClick={() => navigate("/")}>Go to Home</Button>
          </Card>
        ) : (
          <>
            <Card className="divide-y px-4">
              {REASONS.map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-center gap-3 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
                  <div><div className="font-semibold">{title}</div><div className="text-sm text-muted-foreground">{text}</div></div>
                </div>
              ))}
            </Card>
            {prompt ? (
              <Button size="lg" className="h-14 w-full text-base" onClick={promptInstall}><Download /> Install app</Button>
            ) : (
              <Section title={isIOS() ? "On iPhone or iPad" : "How to install"}>
                <ol className="space-y-3">
                  {(isIOS() ? STEPS.ios : STEPS.other).map((step, i) => (
                    <li key={step} className="flex items-center gap-3 text-sm">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </Section>
            )}
          </>
        )}
      </PageBody>
    </>
  );
}
