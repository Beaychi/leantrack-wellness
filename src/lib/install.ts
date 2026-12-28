import { create } from "zustand";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** iPads report themselves as Macs, but Macs have no touch screen. */
export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Safari on a Mac, and every browser on an iPhone or iPad. */
export const isAppleBrowser = () => isIOS() || navigator.vendor === "Apple Computer, Inc.";

export const useInstall = create<{ prompt: BeforeInstallPromptEvent | null; installed: boolean }>()(() => ({
  prompt: null,
  installed: false,
}));

/** The browser offers this once, early, so it has to be caught before any page is open. */
export const listenForInstall = () => {
  useInstall.setState({ installed: isStandalone() });
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    useInstall.setState({ prompt: e as BeforeInstallPromptEvent });
  });
  window.addEventListener("appinstalled", () => useInstall.setState({ prompt: null, installed: true }));
};

export const promptInstall = async () => {
  const { prompt } = useInstall.getState();
  if (!prompt) return;
  await prompt.prompt();
  await prompt.userChoice;
  useInstall.setState({ prompt: null });
};
