import Link from "next/link";
import { notFound } from "next/navigation";
import { FleetNav } from "@/components/fleet-nav";
import { requireRole } from "@/lib/auth";
import { fleetPath, getFleet } from "@/lib/data";
import { formatPlate } from "@/lib/fleet";

// Every page inside one van: its name and number plate, then the van's tabs.
export default async function FleetLayout({
  children,
  params,
}: LayoutProps<"/admin/fleets/[fleetId]">) {
  await requireRole("admin");
  const { fleetId } = await params;
  const fleet = await getFleet(fleetId);
  if (!fleet) notFound();

  return (
    <div className="space-y-6">
      <div className="-mt-2 space-y-3">
        <Link href="/admin" className="text-sm font-medium text-accent-fg">
          ← All fleets
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{fleet.name}</h1>
          {fleet.reg_number && (
            <span className="rounded-md border border-line-strong bg-raised px-2 py-0.5 font-mono text-sm tracking-wider text-fg">
              {formatPlate(fleet.reg_number)}
            </span>
          )}
          {!fleet.active && (
            <span className="rounded-md bg-line-strong px-2 py-0.5 text-xs text-muted">Inactive</span>
          )}
          {(fleet.vehicle || fleet.route) && (
            <span className="text-sm text-muted">
              {[fleet.vehicle, fleet.route].filter(Boolean).join(" · ")}
            </span>
          )}
        </div>
        <FleetNav base={fleetPath(fleet.id)} />
      </div>
      {children}
    </div>
  );
}
