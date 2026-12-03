"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { path: "", label: "Dashboard" },
  { path: "/entries", label: "Entries" },
  { path: "/drivers", label: "Drivers" },
  { path: "/fixed-costs", label: "Fixed costs" },
  { path: "/details", label: "Details" },
];

// Tabs for one van; the current section is underlined.
export function FleetNav({ base }: { base: string }) {
  const pathname = usePathname();
  return (
    <nav className="-mx-4 border-b border-line px-2 sm:mx-0 sm:px-0">
      <div className="flex gap-1 overflow-x-auto">
        {TABS.map((tab) => {
          const href = base + tab.path;
          const active = tab.path === "" ? pathname === base : pathname.startsWith(href);
          return (
            <Link
              key={tab.label}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? "border-accent text-fg" : "border-transparent text-subtle hover:text-fg"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
