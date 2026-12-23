"use client";

import { useState } from "react";

const MAX_WIDTH = 2000; // the server resizes to this width anyway
const LIMIT = 15 * 1024 * 1024;
const SHRINK_OVER = 2 * 1024 * 1024;

/** Draws the photo at no more than 2000 px wide and re-encodes it, so phone and AI images upload fast and never hit size limits. */
async function shrink(file: File): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_WIDTH / bitmap.width);
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const type = file.type === "image/png" ? "image/webp" : "image/jpeg"; // keep transparency for PNGs
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.9));
    if (!blob || blob.size >= file.size) return null;
    const name = file.name.replace(/\.[a-z0-9]+$/i, "") + (type === "image/webp" ? ".webp" : ".jpg");
    return new File([blob], name, { type });
  } catch {
    return null; // the browser can't read it: send the original and let the server decide
  }
}

export function ImageFileInput() {
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  return (
    <>
      <input
        name="file"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        required
        className="mt-1 block w-full text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-navy-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
        onChange={async (e) => {
          const input = e.currentTarget;
          const form = input.form;
          const file = input.files?.[0];
          setNote(null);
          if (!file) return;
          let final = file;
          if (file.size > SHRINK_OVER) {
            const submit = form?.querySelector<HTMLButtonElement>("button");
            if (submit) submit.disabled = true;
            setNote({ text: "Preparing the image…" });
            const small = await shrink(file);
            if (submit) submit.disabled = false;
            if (small) {
              const dt = new DataTransfer();
              dt.items.add(small);
              input.files = dt.files;
              final = small;
            }
          }
          const mb = (n: number) => (n / 1024 / 1024).toFixed(1);
          if (final.size > LIMIT) {
            input.value = "";
            setNote({ text: `This image is ${mb(final.size)} MB, over the 15 MB limit. Please choose a smaller one.`, error: true });
          } else if (final !== file) {
            setNote({ text: `Ready: reduced from ${mb(file.size)} MB to ${mb(final.size)} MB for a faster upload.` });
          }
        }}
      />
      {note && <span className={`mt-1 block text-xs ${note.error ? "text-red-700" : "text-emerald-700"}`}>{note.text}</span>}
    </>
  );
}
