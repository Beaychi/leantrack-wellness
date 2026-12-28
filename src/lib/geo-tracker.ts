import { useLiveStatus } from "@/store/liveStore";
import { metresBetween } from "./route";

/** Turns GPS fixes into distance and a clean line. */
export interface Fix {
  lat: number;
  lon: number;
  accuracy: number;
  time: number;
}

/** What a fix adds: `starts` begins a new line, otherwise the line grows by `metres`. */
export interface Step {
  metres: number;
  starts: boolean;
}

const MAX_ACCURACY_M = 50;

export const createDistanceFilter = (maxSpeed: number) => {
  let anchor: Fix | null = null;
  let rejected = 0;
  /** null for noise, jitter and GPS jumps. */
  return (fix: Fix): Step | null => {
    if (fix.accuracy > MAX_ACCURACY_M) return null;
    if (!anchor) {
      anchor = fix;
      return { metres: 0, starts: true };
    }
    const metres = metresBetween(anchor.lat, anchor.lon, fix.lat, fix.lon);
    const seconds = Math.max(0.5, (fix.time - anchor.time) / 1000);
    if (metres / seconds > maxSpeed) {
      // One wild fix is a glitch; several in a row mean the anchor was the bad one.
      if (++rejected < 3) return null;
      anchor = fix;
      rejected = 0;
      return { metres: 0, starts: true };
    }
    rejected = 0;
    if (metres < Math.max(5, fix.accuracy * 0.5)) return null; // standing still
    anchor = fix;
    return { metres, starts: false };
  };
};

let watchId: number | null = null;

export const startGeoTracking = (exerciseId: string, onStep: (step: Step, lat: number, lon: number) => void) => {
  if (watchId !== null) return;
  if (!("geolocation" in navigator)) {
    useLiveStatus.setState({ gps: "unavailable" });
    return;
  }
  useLiveStatus.setState({ gps: "searching" });
  const filter = createDistanceFilter(exerciseId === "cycling" ? 25 : 10);
  watchId = navigator.geolocation.watchPosition(
    ({ coords, timestamp }) => {
      useLiveStatus.setState({ gps: coords.accuracy > MAX_ACCURACY_M ? "searching" : "on" });
      const { latitude: lat, longitude: lon, accuracy } = coords;
      const step = filter({ lat, lon, accuracy, time: timestamp });
      if (step) onStep(step, lat, lon);
    },
    (error) => {
      if (error.code === error.PERMISSION_DENIED) {
        stopGeoTracking();
        useLiveStatus.setState({ gps: "denied" });
      } else {
        useLiveStatus.setState({ gps: "searching" });
      }
    },
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 30_000 },
  );
};

export const stopGeoTracking = () => {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  if (useLiveStatus.getState().gps !== "denied") useLiveStatus.setState({ gps: "off" });
};
