export type Role = "admin" | "driver";
export type Shift = "day" | "night";
export type EntryShift = Shift | "common";

export const SHIFT_LABELS: Record<EntryShift, string> = {
  day: "Day",
  night: "Night",
  common: "Van bills",
};

// Punjabi (Gurmukhi) shown beside the English, for users who read it better.
export const SHIFT_PA: Record<EntryShift, string> = {
  day: "ਦਿਨ",
  night: "ਰਾਤ",
  common: "ਗੱਡੀ ਦੇ ਬਿੱਲ",
};

// Categories a driver can pick. Must match the "driver adds expense" policy.
export const DRIVER_CATEGORIES = ["diesel", "food", "repair", "service", "toll", "other"] as const;

// Extra categories only admins can use.
export const ADMIN_ONLY_CATEGORIES = ["substitute", "emi", "insurance", "permit_tax"] as const;

export type Category =
  | (typeof DRIVER_CATEGORIES)[number]
  | (typeof ADMIN_ONLY_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  diesel: "Diesel",
  food: "Tea / snacks",
  repair: "Repair",
  service: "Service",
  toll: "Toll / parking",
  other: "Other",
  substitute: "Substitute driver",
  emi: "Van EMI",
  insurance: "Insurance",
  permit_tax: "Permit / tax",
};

export const CATEGORY_PA: Record<Category, string> = {
  diesel: "ਡੀਜ਼ਲ",
  food: "ਚਾਹ-ਪਾਣੀ",
  repair: "ਮੁਰੰਮਤ",
  service: "ਸਰਵਿਸ",
  toll: "ਟੋਲ / ਪਾਰਕਿੰਗ",
  other: "ਹੋਰ",
  substitute: "ਬਦਲੀ ਡਰਾਈਵਰ",
  emi: "ਕਿਸ਼ਤ",
  insurance: "ਬੀਮਾ",
  permit_tax: "ਪਰਮਿਟ / ਟੈਕਸ",
};

export const FIXED_COST_CATEGORIES = ["emi", "insurance", "permit_tax", "other"] as const;

export const MIN_PASSWORD_LENGTH = 6;
