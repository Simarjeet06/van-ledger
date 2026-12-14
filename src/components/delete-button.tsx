"use client";

import { deleteEntry } from "@/lib/entry-actions";

export function DeleteEntryButton({
  kind,
  id,
  fleetId,
}: {
  kind: "expense" | "payment";
  id: string;
  fleetId: string;
}) {
  return (
    <form
      action={deleteEntry}
      onSubmit={(e) => {
        if (!confirm("Delete this entry? / ਕੀ ਇਹ ਐਂਟਰੀ ਮਿਟਾਉਣੀ ਹੈ?\n\nA copy is kept in the audit log.")) e.preventDefault();
      }}
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="fleet_id" value={fleetId} />
      <button className="flex min-h-11 items-center rounded-xl px-3 font-semibold text-bad-fg hover:bg-bad-soft">Delete</button>
    </form>
  );
}
