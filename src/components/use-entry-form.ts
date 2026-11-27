"use client";

import { startTransition, useActionState, useState } from "react";
import type { EntryFormState } from "@/lib/entry-actions";
import { uploadBill } from "@/lib/upload-bill";

type Action = (state: EntryFormState, formData: FormData) => Promise<EntryFormState>;

// Uploads the optional bill photo first, then submits the form to the server
// action with the photo's storage path.
export function useEntryForm(action: Action) {
  const [state, formAction, saving] = useActionState(action, undefined);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string>();

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const photo = formData.get("photo");
    formData.delete("photo");
    setUploadError(undefined);

    if (photo instanceof File && photo.size > 0) {
      setUploading(true);
      try {
        formData.set("bill_path", await uploadBill(photo));
      } catch {
        setUploadError("Photo upload failed. Check your internet and try again.");
        return;
      } finally {
        setUploading(false);
      }
    }
    startTransition(() => formAction(formData));
  }

  return {
    onSubmit,
    pending: saving || uploading,
    error: uploadError ?? state?.error,
  };
}
