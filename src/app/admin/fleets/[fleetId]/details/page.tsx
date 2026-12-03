import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { FleetFields } from "@/components/fleet-fields";
import { requireRole } from "@/lib/auth";
import { getFleet } from "@/lib/data";
import { updateFleet } from "@/app/admin/actions";

export default async function FleetDetailsPage({
  params,
}: PageProps<"/admin/fleets/[fleetId]/details">) {
  await requireRole("admin");
  const { fleetId } = await params;
  const fleet = await getFleet(fleetId);
  if (!fleet) notFound();

  return (
    <section className="max-w-xl rounded-2xl border border-line bg-surface p-4 shadow-sm shadow-black/20">
      <h2 className="mb-3 text-lg font-semibold">Van details</h2>
      <ActionForm action={updateFleet.bind(null, fleet.id)} submitLabel="Save details">
        <FleetFields fleet={fleet} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={fleet.active} className="h-4 w-4" />
          Active (untick if the van is sold or off the road; its records are kept)
        </label>
      </ActionForm>
    </section>
  );
}
