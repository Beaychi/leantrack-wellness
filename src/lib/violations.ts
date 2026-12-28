/** The one list of "I cheated" rules, shared by onboarding, the cheat log and meal logging. */

export interface CheatRule {
  id: string;
  label: string;
  description: string;
  resetsStreak: boolean;
  keywords: string[];
}

export const CHEAT_RULES: CheatRule[] = [
  { id: "sugary-drink", label: "Sugary Drinks", description: "Soda, energy drinks, sweetened beverages", resetsStreak: true, keywords: ["soda", "coca-cola", "coca cola", "coke", "pepsi", "fanta", "sprite", "mountain dew", "energy drink", "red bull", "sugary drink", "soft drink", "ginger ale", "root beer", "juice box", "fruit punch", "lemonade", "sweet tea", "milkshake", "frappe", "frappuccino", "slurpee"] },
  { id: "alcohol", label: "Alcohol", description: "Beer, wine, spirits, cocktails", resetsStreak: true, keywords: ["beer", "wine", "vodka", "whiskey", "whisky", "rum", "gin", "tequila", "brandy", "cognac", "liquor", "cocktail", "margarita", "mojito", "champagne", "alcohol", "lager", "ale", "stout", "bourbon", "scotch", "soju", "prosecco", "sangria", "daiquiri", "martini", "mimosa"] },
  { id: "peanuts", label: "Peanuts", description: "Peanuts, groundnuts, peanut butter", resetsStreak: true, keywords: ["peanut", "groundnut"] },
  { id: "pizza", label: "Pizza", description: "All pizza types", resetsStreak: true, keywords: ["pizza", "calzone", "dominos"] },
  { id: "pasta", label: "Pasta & Noodles", description: "Spaghetti, noodles, macaroni, ramen", resetsStreak: true, keywords: ["pasta", "spaghetti", "penne", "fettuccine", "lasagna", "lasagne", "macaroni", "mac and cheese", "ravioli", "tortellini", "linguine", "rigatoni", "carbonara", "noodle", "ramen", "udon", "lo mein", "chow mein", "pad thai"] },
  { id: "fast-food", label: "Fast Food", description: "McDonald's, KFC, Burger King, etc.", resetsStreak: true, keywords: ["mcdonalds", "mcdonald's", "burger king", "wendys", "kfc", "kentucky fried", "taco bell", "chick-fil-a", "popeyes", "five guys", "shake shack", "fast food"] },
  { id: "fried-food", label: "Fried Foods", description: "French fries, fried chicken, deep-fried items", resetsStreak: true, keywords: ["fried chicken", "french fries", "fries", "onion ring", "fried fish", "fish and chips", "fried shrimp", "chicken nugget", "corn dog", "fried food", "deep fried", "deep-fried"] },
  { id: "junk-food", label: "Junk Food & Sweets", description: "Chips, candy, cake, ice cream, cookies", resetsStreak: true, keywords: ["chips", "doritos", "cheetos", "nachos", "candy", "chocolate bar", "skittles", "snickers", "twix", "kit kat", "cookie", "cake", "cupcake", "brownie", "donut", "doughnut", "ice cream", "gelato", "pastry", "muffin", "cinnamon roll"] },
  { id: "processed-meat", label: "Processed Meat", description: "Hot dogs, sausage, bacon, salami", resetsStreak: true, keywords: ["hot dog", "hotdog", "sausage", "bacon", "salami", "pepperoni", "bologna", "spam", "corned beef", "processed meat"] },
  { id: "excess-oil", label: "Used Too Much Oil", description: "", resetsStreak: false, keywords: [] },
  { id: "large-portion", label: "Ate Large Portion", description: "", resetsStreak: false, keywords: [] },
  { id: "skipped-meal", label: "Skipped Planned Meal", description: "", resetsStreak: false, keywords: [] },
  { id: "late-eating", label: "Ate Too Late", description: "", resetsStreak: false, keywords: [] },
  { id: "other", label: "Other Violation", description: "", resetsStreak: false, keywords: [] },
];

export const STREAK_RESET_RULES = CHEAT_RULES.filter((r) => r.resetsStreak);

export const CUSTOM_CHEAT_ITEMS_KEY = "leantrack_custom_cheat_items";

export const getCustomCheatItems = (): string[] => {
  try {
    const items = JSON.parse(localStorage.getItem(CUSTOM_CHEAT_ITEMS_KEY) || "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

export const customCheatId = (item: string) => `custom-${item.toLowerCase().trim().replace(/\s+/g, "-")}`;

export const resetsStreak = (cheatType: string): boolean =>
  STREAK_RESET_RULES.some((r) => r.id === cheatType) ||
  getCustomCheatItems().some((item) => customCheatId(item) === cheatType);

/** Foods whose name contains a rule word but which are fine. */
const SAFE_PHRASES = /\b(?:rice cakes?|wine vinegar|cider vinegar|(?:non[- ]?alcoholic|alcohol[- ]free|sugar[- ]free|zero[- ]sugar)\s+[a-z]+)\b/g;

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const mentions = (text: string, word: string) =>
  new RegExp(`(?:^|[^a-z])${escapeRegExp(word.toLowerCase())}(?:s|es)?(?:$|[^a-z])`).test(text);

/** Whole-word match, so "ginger", "kale" and "drumstick" aren't read as gin, ale and rum. */
export const detectViolation = (foodName: string): { id: string; label: string } | null => {
  const text = foodName.toLowerCase().replace(SAFE_PHRASES, " ");
  for (const rule of CHEAT_RULES) {
    if (rule.keywords.some((k) => mentions(text, k))) return { id: rule.id, label: rule.label };
  }
  for (const item of getCustomCheatItems()) {
    if (item.trim() && mentions(text, item.trim())) return { id: customCheatId(item), label: item };
  }
  return null;
};
