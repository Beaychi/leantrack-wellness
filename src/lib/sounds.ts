const NOTES: Record<string, number[]> = {
  chime: [523, 659, 784],
  bell: [440, 554, 659],
  alarm: [880, 440, 880, 440],
  gentle: [262, 294, 330],
  energetic: [523, 698, 880, 1047],
};

export const SOUND_OPTIONS = [
  { id: "chime", name: "Chime" },
  { id: "bell", name: "Bell" },
  { id: "alarm", name: "Alarm" },
  { id: "gentle", name: "Gentle" },
  { id: "energetic", name: "Energetic" },
];

let audioContext: AudioContext | null = null;

/** Short tone made on the device. Browsers only allow it after the user has touched the page. */
export const playSound = async (sound = "chime") => {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioContext ??= new Ctx();
    if (audioContext.state === "suspended") await audioContext.resume();
    const step = sound === "alarm" ? 0.15 : 0.2;
    (NOTES[sound] ?? NOTES.chime).forEach((freq, i) => {
      const osc = audioContext!.createOscillator();
      const gain = audioContext!.createGain();
      const at = audioContext!.currentTime + i * step;
      osc.connect(gain).connect(audioContext!.destination);
      osc.type = sound === "alarm" ? "square" : sound === "gentle" ? "sine" : "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.3, at);
      gain.gain.exponentialRampToValueAtTime(0.01, at + step + 0.1);
      osc.start(at);
      osc.stop(at + step + 0.1);
    });
  } catch {
    // Sound is a bonus; the notification itself still shows.
  }
};

/** Uses the phone's own voice; free and works offline. */
export const speak = (text: string) => {
  if (!("speechSynthesis" in window)) return;
  const words = new SpeechSynthesisUtterance(text);
  words.lang = "en";
  window.speechSynthesis.speak(words);
};
