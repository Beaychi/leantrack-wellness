/**
 * Lock-screen card.
 *
 * Web apps can't create iPhone Live Activities or Android "Live Updates"; those are
 * for native apps only. What both systems do show on the lock screen for a web app
 * is the media player card. So the workout plays an inaudible loop and publishes
 * its own title, picture, progress bar and pause button. The phone runs the clock on
 * that card by itself, so the text never contains a time: it would freeze between
 * updates and contradict the real one. The audio also keeps the app from being frozen.
 */
import { useLiveStatus } from "@/store/liveStore";
import { figurePath } from "./figures";

interface Card {
  title: string;
  subtitle: string;
  exerciseId: string;
  /** How far round the track, 0 to 1 */
  lap: number;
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
let shown = "";
let clock: { duration: number; position: number; since: number; paused: boolean } | null = null;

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

/** Corner to corner once round, clockwise from the middle of the top. */
const trackPath = (size: number, inset: number, radius: number) => {
  const near = inset;
  const far = size - inset;
  const r = radius;
  return `M${size / 2} ${near}H${far - r}A${r} ${r} 0 0 1 ${far} ${near + r}V${far - r}A${r} ${r} 0 0 1 ${far - r} ${far}H${near + r}A${r} ${r} 0 0 1 ${near} ${far - r}V${near + r}A${r} ${r} 0 0 1 ${near + r} ${near}Z`;
};

/**
 * LeanTrack's own picture: the edge is a running track, the coral lane is how far round
 * you are, and the dot is you. Used on the lock screen and in Android's notification.
 */
export const drawTrack = (exerciseId: string, lap: number, size = 512): string => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  if (!c) return "";
  c.scale(size / 512, size / 512);

  const sky = c.createLinearGradient(0, 0, 512, 512);
  sky.addColorStop(0, cssColor("--primary"));
  sky.addColorStop(1, cssColor("--accent"));
  c.fillStyle = sky;
  c.fillRect(0, 0, 512, 512);

  const d = trackPath(512, 62, 130);
  const lane = new Path2D(d);
  c.lineWidth = 60;
  c.strokeStyle = "rgba(255,255,255,0.2)";
  c.stroke(lane);
  c.lineWidth = 4;
  c.strokeStyle = "rgba(255,255,255,0.35)";
  c.stroke(new Path2D(trackPath(512, 26, 166)));
  c.stroke(new Path2D(trackPath(512, 98, 94)));

  const ruler = document.createElementNS("http://www.w3.org/2000/svg", "path");
  ruler.setAttribute("d", d);
  const length = ruler.getTotalLength();
  const done = Math.min(1, Math.max(0, lap)) * length;
  const you = ruler.getPointAtLength(done);
  c.lineWidth = 60;
  c.strokeStyle = cssColor("--secondary");
  c.setLineDash([done, length]);
  c.stroke(lane);
  c.setLineDash([]);
  c.fillStyle = "#fff";
  c.fillRect(251, 32, 10, 60); // the start line
  c.beginPath();
  c.arc(you.x, you.y, 42, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = cssColor("--secondary");
  c.beginPath();
  c.arc(you.x, you.y, 22, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = "#fff";
  c.translate(256 - 12 * 10, 256 - 12.5 * 10);
  c.scale(10, 10);
  c.fill(new Path2D(figurePath(exerciseId)));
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

const showPosition = () => {
  if (!clock) return;
  const { duration, since, paused } = clock;
  const position = Math.min(duration, clock.position + (paused ? 0 : (Date.now() - since) / 1000));
  try {
    navigator.mediaSession.setPositionState({ duration, position, playbackRate: 1 });
  } catch {
    // This browser has no lock-screen clock.
  }
};

/** Call from a tap where possible: browsers only start audio after one. */
export const startLockScreen = (h: Handlers) => {
  if (!("mediaSession" in navigator)) return;
  handlers = h;
  if (audio) return;
  audio = new Audio(createQuietLoop());
  audio.loop = true;
  // Every time the loop starts over, the phone takes its clock back to zero.
  audio.addEventListener("seeked", showPosition);
  audio.addEventListener("playing", showPosition);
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

export const updateLockScreen = ({ title, subtitle, exerciseId, lap, duration, position, paused }: Card) => {
  if (!audio) return;
  if (paused && !audio.paused) audio.pause();
  if (!paused && audio.paused && useLiveStatus.getState().lockScreen === "on") play();

  // Setting it again makes the card flicker, so only when it says something new.
  const text = `${title}|${subtitle}|${Math.round(lap * 50)}`;
  if (text !== shown) {
    shown = text;
    const artwork = drawTrack(exerciseId, lap);
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist: subtitle,
      album: "LeanTrack",
      artwork: artwork ? [{ src: artwork, sizes: "512x512", type: "image/png" }] : [],
    });
  }
  navigator.mediaSession.playbackState = paused ? "paused" : "playing";
  // An endless duration makes iPhones show "Live" instead of a clock, so without a goal the bar fills once an hour.
  clock = { duration: duration || (Math.floor(position / 3600) + 1) * 3600, position, since: Date.now(), paused };
  showPosition();
};

export const stopLockScreen = () => {
  if (!audio) return;
  audio.pause();
  URL.revokeObjectURL(audio.src);
  audio.removeAttribute("src");
  audio = null;
  shown = "";
  clock = null;
  navigator.mediaSession.metadata = null;
  navigator.mediaSession.playbackState = "none";
  useLiveStatus.setState({ lockScreen: "off" });
};
