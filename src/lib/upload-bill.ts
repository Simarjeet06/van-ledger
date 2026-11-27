import imageCompression from "browser-image-compression";
import { createClient } from "./supabase/client";
import { todayIST } from "./dates";

// Shrinks the photo on the phone (to ~250 KB) and uploads it to the private
// "bills" bucket under the user's own folder. Returns the storage path.
export async function uploadBill(file: File): Promise<string> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  const compressed = await imageCompression(file, {
    maxSizeMB: 0.25,
    maxWidthOrHeight: 1600,
    useWebWorker: true,
    fileType: "image/jpeg",
  });

  const path = `${user.id}/${todayIST().slice(0, 7)}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from("bills")
    .upload(path, compressed, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}
