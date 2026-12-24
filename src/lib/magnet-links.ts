import { magnetFile, type Magnet } from "@/lib/magnets";
import { signKey } from "@/lib/signed";

/** A checklist's download link with its key: only handed out after the name-and-email form, and in our emails. */
export const magnetDownload = (m: Magnet) => {
  const f = magnetFile(m);
  return `${f}?k=${signKey(f.split("/").pop()!)}`;
};
