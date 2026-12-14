import Link from "next/link";
import { notFound } from "next/navigation";
import { FleetNav } from "@/components/fleet-nav";
import { requireRole } from "@/lib/auth";
import { fleetPath, getFleet } from "@/lib/data";
import { formatPlate } from "@/lib/fleet";

// Every page inside one van: the van (tap to change), then the van's tabs, on
// the dark band; the page itself below.
export default async function FleetLayout({
  children,
  params,
}: LayoutProps<"/admin/fleets/[fleetId]">) {
  await requireRole("admin");
  const { fleetId } = await params;
  const fleet = await getFleet(fleetId);
  if (!fleet) notFound();

  return (
    <>
      <div className="bg-ink text-white">
        <div className="mx-auto max-w-6xl space-y-2 px-4 pt-1">
          <Link
            href="/admin"
            className="inline-flex min-h-11 flex-wrap items-center gap-x-2 rounded-full bg-white/12 px-4 py-1 text-[15px] font-semibold hover:bg-white/20"
          >
            {fleet.name}
            {fleet.reg_number && <span className="font-medium text-ink-fg">{formatPlate(fleet.reg_number)}</span>}
            {!fleet.active && <span className="font-medium text-ink-fg">· not in use</span>}
            <span className="font-medium text-ink-fg">· change van</span>
          </Link>
          <FleetNav base={fleetPath(fleet.id)} />
        </div>
      </div>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</div>
    </>
  );
}
