/**
 * Lock-screen card.
 *
 * Web apps can't create iPhone Live Activities or Android "Live Updates"; those are
 * for native apps only. What both systems do show on the lock screen for a web app
 * is the media player card. So the workout plays an inaudible loop and publishes
 * its own title, picture, progress bar and pause button. The phone moves the
 * progress bar itself, and the running audio stops it from freezing the app.
 */
import { useLiveStatus } from "@/store/liveStore";

interface Card {
  title: string;
  subtitle: string;
  /** Seconds; 0 = no limit */
  duration: number;
  position: number;
  paused: boolean;
}

interface Handlers {
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
}

let audio: HTMLAudioElement | null = null;
let handlers: Handlers | null = null;
let artwork = "";
let artworkKey = "";

/**
 * 10 s of a 30 Hz tone at about -60 dB: far too quiet and low for a phone speaker,
 * but not digital silence, which browsers treat as "not playing".
 */
const createQuietLoop = (): string => {
  const rate = 8000;
  const samples = rate * 10;
  const view = new DataView(new ArrayBuffer(44 + samples * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) view.setInt16(44 + i * 2, Math.round(Math.sin((2 * Math.PI * 30 * i) / rate) * 33), true);
  return URL.createObjectURL(new Blob([view], { type: "audio/wav" }));
};

const cssColor = (name: string) => `hsl(${getComputedStyle(document.documentElement).getPropertyValue(name).trim()})`;

/** Progress ring in the app's own colours; also used as the tray notification's picture. */
export const drawRing = (fraction: number, label: string, caption: string, size = 512): string => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  if (!c) return "";
  const mid = size / 2;
  const width = size * 0.07;
  c.fillStyle = cssColor("--primary");
  c.fillRect(0, 0, size, size);
  c.lineWidth = width;
  c.lineCap = "round";
  c.strokeStyle = "rgba(255,255,255,0.25)";
  c.beginPath();
  c.arc(mid, mid, size * 0.38, 0, Math.PI * 2);
  c.stroke();
  if (fraction > 0) {
    c.strokeStyle = cssColor("--secondary");
    c.beginPath();
    c.arc(mid, mid, size * 0.38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, fraction));
    c.stroke();
  }
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.font = `800 ${size * 0.25}px "Plus Jakarta Sans", system-ui, sans-serif`;
  c.fillText(label, mid, mid + size * 0.06, size * 0.6);
  c.font = `600 ${size * 0.085}px "Plus Jakarta Sans", system-ui, sans-serif`;
  c.fillText(caption, mid, mid + size * 0.18, size * 0.5);
  return canvas.toDataURL("image/png");
};

const play = async () => {
  if (!audio) return;
  try {
    await audio.play();
    useLiveStatus.setState({ lockScreen: "on" });
  } catch {
    // After a reload the browser wants one tap before it allows audio again.
    if (!audio) return;
    useLiveStatus.setState({ lockScreen: "blocked" });
    document.addEventListener("pointerdown", () => audio?.paused && play(), { once: true });
  }
};

/** Call from a tap where possible: browsers only start audio after one. */
export const startLockScreen = (h: Handlers) => {
  if (!("mediaSession" in navigator)) return;
  handlers = h;
  if (audio) return;
  audio = new Audio(createQuietLoop());
  audio.loop = true;
  const on = (action: MediaSessionAction, fn: (() => void) | null) => {
    try {
      navigator.mediaSession.setActionHandler(action, fn);
    } catch {
      // This browser doesn't know the action.
    }
  };
  on("play", () => handlers?.onResume());
  on("pause", () => handlers?.onPause());
  on("stop", () => handlers?.onFinish());
  play();
};

export const updateLockScreen = ({ title, subtitle, duration, position, paused }: Card) => {
  if (!audio) return;
  if (paused && !audio.paused) audio.pause();
  if (!paused && audio.paused && useLiveStatus.getState().lockScreen === "on") play();

  const minutes = Math.ceil((duration > 0 ? duration - position : position) / 60);
  const key = `${minutes}|${paused}|${duration}`;
  if (key !== artworkKey) {
    artworkKey = key;
    artwork = drawRing(duration > 0 ? position / duration : 0, String(minutes), paused ? "paused" : duration > 0 ? "min left" : "min");
  }
  navigator.mediaSession.metadata = new MediaMetadata({
    title,
    artist: subtitle,
    album: "LeanTrack",
    artwork: artwork ? [{ src: artwork, sizes: "512x512", type: "image/png" }] : [],
  });
  navigator.mediaSession.playbackState = paused ? "paused" : "playing";
  try {
    navigator.mediaSession.setPositionState(
      duration > 0 ? { duration, position: Math.min(position, duration), playbackRate: 1 } : { duration: Infinity, position, playbackRate: 1 },
    );
  } catch {
    // Some browsers don't accept an endless duration; the title still shows the time.
  }
};

export const stopLockScreen = () => {
  if (!audio) return;
  audio.pause();
  URL.revokeObjectURL(audio.src);
  audio.removeAttribute("src");
  audio = null;
  artworkKey = "";
  navigator.mediaSession.metadata = null;
  navigator.mediaSession.playbackState = "none";
  useLiveStatus.setState({ lockScreen: "off" });
};
