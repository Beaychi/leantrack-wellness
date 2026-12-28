/**
 * Live heart rate from a watch or chest strap, over Bluetooth.
 *
 * Works with anything that sends the standard Bluetooth heart rate signal, in browsers
 * that have Web Bluetooth (Chrome, Edge and Samsung Internet on Android, and desktop
 * Chrome and Edge). No iPhone browser has it. A website can't look for devices by
 * itself: the browser shows its own list, after a tap.
 */
import { create } from "zustand";
import { parseHeartRate } from "./heart-rate";

interface WatchState {
  status: "off" | "connecting" | "on" | "lost";
  name: string;
  /** null while there is no fresh reading */
  bpm: number | null;
  battery: number | null;
}

const OFF: WatchState = { status: "off", name: "", bpm: null, battery: null };

export const useWatch = create<WatchState>()(() => OFF);

// The parts of Web Bluetooth used here; TypeScript doesn't ship these types.
interface Characteristic extends EventTarget {
  value?: DataView;
  readValue(): Promise<DataView>;
  startNotifications(): Promise<unknown>;
}
interface Server {
  getPrimaryService(name: string): Promise<{ getCharacteristic(name: string): Promise<Characteristic> }>;
}
interface Device extends EventTarget {
  id: string;
  name?: string;
  gatt: { connected: boolean; connect(): Promise<Server>; disconnect(): void };
}
interface Bluetooth {
  requestDevice(options: object): Promise<Device>;
  getDevices?(): Promise<Device[]>;
}

const bluetooth = () => (navigator as unknown as { bluetooth?: Bluetooth }).bluetooth;

export const watchSupported = () => !!bluetooth();

const KNOWN_KEY = "leantrack_watch";
export const hasConnectedBefore = () => localStorage.getItem(KNOWN_KEY) !== null;

/** Seconds to wait before each try after the watch goes out of range. */
const RETRY_AFTER = [1, 3, 5, 10, 20, 30, 30, 30, 60, 60];
const FRESH_MS = 10_000;

let device: Device | null = null;
let staleTimer = 0;
let retryTimer = 0;

const onReading = (e: Event) => {
  const { value } = e.target as Characteristic;
  if (!value) return;
  useWatch.setState({ bpm: parseHeartRate(value) });
  window.clearTimeout(staleTimer);
  staleTimer = window.setTimeout(() => useWatch.setState({ bpm: null }), FRESH_MS);
};

const listen = async (target: Device) => {
  const server = await target.gatt.connect();
  const heart = await (await server.getPrimaryService("heart_rate")).getCharacteristic("heart_rate_measurement");
  heart.addEventListener("characteristicvaluechanged", onReading);
  await heart.startNotifications();
  if (device !== target) {
    target.gatt.disconnect(); // disconnected, or another watch chosen, while this one was connecting
    return;
  }
  useWatch.setState({ status: "on", name: target.name || "Your watch" });
  try {
    const level = await (await server.getPrimaryService("battery_service")).getCharacteristic("battery_level");
    useWatch.setState({ battery: (await level.readValue()).getUint8(0) });
  } catch {
    // Not every watch shares its battery level.
  }
};

const retry = (target: Device, attempt = 0) => {
  if (device !== target) return;
  if (attempt >= RETRY_AFTER.length) {
    disconnectWatch();
    return;
  }
  retryTimer = window.setTimeout(() => {
    listen(target).catch(() => retry(target, attempt + 1));
  }, RETRY_AFTER[attempt] * 1000);
};

const onDropped = (e: Event) => {
  if (e.target !== device) return;
  useWatch.setState({ status: "lost", bpm: null });
  retry(device);
};

const adopt = async (target: Device): Promise<boolean> => {
  disconnectWatch();
  device = target;
  useWatch.setState({ ...OFF, status: "connecting", name: target.name || "Your watch" });
  target.addEventListener("gattserverdisconnected", onDropped);
  try {
    await listen(target);
    localStorage.setItem(KNOWN_KEY, target.id);
    return true;
  } catch {
    if (device === target) disconnectWatch();
    return false;
  }
};

/** Must be called from a tap. "none" = the list was closed without choosing. */
export const connectWatch = async (): Promise<"on" | "none" | "failed"> => {
  try {
    const chosen = await bluetooth().requestDevice({ filters: [{ services: ["heart_rate"] }], optionalServices: ["battery_service"] });
    return (await adopt(chosen)) ? "on" : "failed";
  } catch (error) {
    return (error as DOMException).name === "NotFoundError" ? "none" : "failed";
  }
};

export const disconnectWatch = () => {
  const old = device;
  device = null;
  window.clearTimeout(retryTimer);
  window.clearTimeout(staleTimer);
  old?.removeEventListener("gattserverdisconnected", onDropped);
  if (old?.gatt.connected) old.gatt.disconnect();
  useWatch.setState(OFF);
};

/** After a reload, browsers that remember devices can reconnect without asking again. */
export const reconnectWatch = async () => {
  const id = localStorage.getItem(KNOWN_KEY);
  if (!id || device || !bluetooth()?.getDevices) return;
  try {
    const known = (await bluetooth().getDevices()).find((d) => d.id === id);
    if (known && !device) await adopt(known);
  } catch {
    // The user can still connect with a tap.
  }
};
