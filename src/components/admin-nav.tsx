"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/entries", label: "Entries" },
  { href: "/admin/drivers", label: "Drivers" },
  { href: "/admin/fixed-costs", label: "Fixed costs" },
];

// Tabs under the header; the current section is highlighted.
export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="border-b border-line bg-canvas">
      <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2">
        {NAV.map((item) => {
          const active =
            item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`-mb-px whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
                active
                  ? "border-accent text-fg"
                  : "border-transparent text-subtle hover:text-fg"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
