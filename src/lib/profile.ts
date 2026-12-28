export interface UserProfile {
  fullName: string;
  age: string;
  gender: string;
  height: string;
  heightInches: string;
  heightUnit: "cm" | "ft";
  goalWeight: string;
  weightUnit: "kg" | "lbs";
  avatar: string | null;
}

const KEY = "leantrack_profile";

const EMPTY: UserProfile = {
  fullName: "",
  age: "",
  gender: "",
  height: "",
  heightInches: "",
  heightUnit: "cm",
  goalWeight: "",
  weightUnit: "kg",
  avatar: null,
};

export const getProfile = (): UserProfile => {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return EMPTY;
  }
};

/** Returns false when the phone's storage is full. */
export const saveProfile = (profile: UserProfile): boolean => {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    return false;
  }
  window.dispatchEvent(new CustomEvent("profileUpdated"));
  return true;
};

export const getHeightCm = (p: UserProfile = getProfile()): number | null => {
  const height = parseFloat(p.height) || 0;
  const cm = p.heightUnit === "ft" ? (height * 12 + (parseFloat(p.heightInches) || 0)) * 2.54 : height;
  return cm > 50 && cm < 260 ? cm : null;
};

export const formatHeight = (p: UserProfile): string =>
  !p.height ? "" : p.heightUnit === "ft" ? `${p.height}'${p.heightInches || 0}"` : `${p.height} cm`;
