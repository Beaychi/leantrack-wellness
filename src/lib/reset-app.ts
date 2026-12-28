import { useTimerStore } from "@/store/timerStore";
import { cancelPlanJob } from "./plan-job";
import { disablePush } from "./push-notifications";

const isOurs = (key: string) =>
  key.startsWith("leantrack_") || key.startsWith("notification_") || ["celebratedMilestones", "pwa_install_dismissed"].includes(key);

/** Erases everything LeanTrack keeps on this device, then starts over. */
export const resetApp = async () => {
  useTimerStore.setState({ timer: null, summary: null });
  cancelPlanJob();
  await Promise.race([disablePush(), new Promise((resolve) => setTimeout(resolve, 3000))]);
  Object.keys(localStorage).filter(isOurs).forEach((key) => localStorage.removeItem(key));
  window.location.replace("/");
};
