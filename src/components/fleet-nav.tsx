"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Pa } from "./pa";

const TABS = [
  { path: "", label: "Home", pa: "ਘਰ" },
  { path: "/entries", label: "All entries", pa: "ਸਾਰਾ ਹਿਸਾਬ" },
  { path: "/drivers", label: "Drivers", pa: "ਡਰਾਈਵਰ" },
  { path: "/fixed-costs", label: "Monthly bills", pa: "ਮਹੀਨੇ ਦੇ ਬਿੱਲ" },
  { path: "/details", label: "Van papers", pa: "ਗੱਡੀ ਦੇ ਕਾਗ਼ਜ਼" },
];

// Tabs for one van, on the dark band; the current section is underlined.
export function FleetNav({ base }: { base: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Van sections" className="-mx-4 overflow-x-auto px-2">
      <div className="flex gap-0.5">
        {TABS.map((tab) => {
          const href = base + tab.path;
          const active = tab.path === "" ? pathname === base : pathname.startsWith(href);
          return (
            <Link
              key={tab.label}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`whitespace-nowrap border-b-4 px-3.5 py-2.5 leading-tight transition-colors ${
                active ? "border-white font-bold text-white" : "border-transparent font-semibold text-ink-fg hover:text-white"
              }`}
            >
              {tab.label}
              <Pa className="block text-sm text-ink-fg">{tab.pa}</Pa>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
