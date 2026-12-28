/**
 * Notices for things the user just achieved.
 *
 * These used to go through the server's push function without naming a recipient,
 * which sent every user's events to every other user. They are about this device,
 * so they are now shown by this device. On screen, the app's own messages do the job.
 */
import { showAppNotification } from "./notifications";

const notifyIfHidden = (title: string, body: string, tag: string, url = "/") => {
  if (document.visibilityState === "visible") return;
  showAppNotification({ title, body, tag, url, sticky: true });
};

export const pushEvents = {
  allMealsCompleted: () =>
    notifyIfHidden("All Meals Done! 🏆", "Amazing job! You've completed all your meals for today!", "leantrack-all-meals", "/meals"),
  waterGoalReached: () =>
    notifyIfHidden("Water Goal Reached! 💧", "Great job staying hydrated! You've hit your daily water goal!", "leantrack-water-goal"),
};
