"use client";

import { deleteEntry } from "@/lib/entry-actions";

export function DeleteEntryButton({ kind, id }: { kind: "expense" | "payment"; id: string }) {
  return (
    <form
      action={deleteEntry}
      onSubmit={(e) => {
        if (!confirm("Delete this entry? A copy is kept in the audit log.")) e.preventDefault();
      }}
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <button className="text-sm font-medium text-bad-fg hover:underline">Delete</button>
    </form>
  );
}
