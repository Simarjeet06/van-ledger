import type { Category } from "@/lib/constants";

// Simple stroke icons, so people can find things by picture as well as word.
const PATHS = {
  diesel:
    "M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M6 8h6M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V8l-3-3",
  tea: "M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3",
  repair:
    "M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8 6.2 21l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z",
  service: "M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z",
  toll: "M3 10h18v4H3zM5 14v7M19 14v7M7 10l3 4M12 10l3 4M17 10l3 4",
  other: "M5 12h.01M12 12h.01M19 12h.01",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5",
  bank: "M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18M12 3l9 5H3z",
  shield: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z",
  paper: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5",
  in: "M12 4v13M6 11l6 6 6-6M5 20h14",
  out: "M12 20V7M6 13l6-6 6 6M5 4h14",
  wallet: "M3 8h18v11H3zM3 8l3-4h12l3 4M16 13.5h2",
  camera: "M4 8h3l1.5-2h7L17 8h3v11H4zM12 16.3a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  back: "M15 5l-7 7 7 7",
  phone:
    "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
} as const;

export type IconName = keyof typeof PATHS;

export const CATEGORY_ICONS: Record<Category, IconName> = {
  diesel: "diesel",
  food: "tea",
  repair: "repair",
  service: "service",
  toll: "toll",
  other: "other",
  substitute: "person",
  emi: "bank",
  insurance: "shield",
  permit_tax: "paper",
};

export function Icon({
  name,
  size = 24,
  strokeWidth = 1.9,
  className = "",
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "other" ? 3.5 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
