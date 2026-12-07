"use client";

import * as React from "react";
import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

export function ImageUploader({
  value,
  onChange,
  label = "Item Photograph",
}: {
  value?: string;
  onChange: (url: string) => void;
  label?: string;
}) {
  const { toast } = useToast();
  const [uploading, setUploading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }

      onChange(data.url);
      toast({
        type: "success",
        title: "Image uploaded",
        description: "Your photo has been attached to this report.",
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Could not upload image.",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
        {label}
      </label>

      {value ? (
        <div className="relative overflow-hidden rounded-2xl border border-line bg-canvas">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Uploaded preview"
            className="aspect-[16/9] w-full object-cover"
          />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface/95 px-3 py-1.5 text-xs font-medium text-rose-600 shadow-xs hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-canvas/60 px-6 py-8 text-center transition-colors hover:border-royal hover:bg-royal-50/30"
        >
          {uploading ? (
            <Loader2 className="h-7 w-7 animate-spin text-royal" />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-royal shadow-xs">
              <UploadCloud className="h-5 w-5" />
            </div>
          )}
          <p className="mt-3 text-sm font-medium text-ink">
            {uploading ? "Uploading image..." : "Click to upload item photo"}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            PNG, JPG, or WebP up to 5 MB
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <ImagePlus className="h-4 w-4 shrink-0 text-ink-subtle" />
        <input
          type="url"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste an image URL (optional)"
          className="h-9 w-full rounded-xl border border-line bg-surface px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-royal focus:outline-none"
        />
      </div>
    </div>
  );
}
