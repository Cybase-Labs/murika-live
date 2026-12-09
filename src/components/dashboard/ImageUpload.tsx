"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import toast from "react-hot-toast";
import { uploadFile, type FileUploadResponse } from "@/services/resource-categories";

type ImageUploadProps = {
  label: string;
  multiple?: boolean;
  files: string[];
  onChange: (files: string[]) => void;
  onUploaded?: (result: FileUploadResponse) => void;
  variant?: "compact" | "dropzone";
};

function streamUrlForFile(fileId: string) {
  return `/api/files/stream/id/${fileId}`;
}

export default function ImageUpload({
  label,
  multiple = false,
  files,
  onChange,
  onUploaded,
  variant = "compact",
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [previews, setPreviews] = useState<string[]>(files);

  useEffect(() => {
    setPreviews(files);
  }, [files]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selectedFiles.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of selectedFiles) {
        const result = await uploadFile(file);
        if (!result?.id) throw new Error("Upload did not return a file id.");
        uploadedUrls.push(streamUrlForFile(result.id));
        onUploaded?.(result);
      }

      const next = multiple ? [...previews, ...uploadedUrls] : uploadedUrls.slice(0, 1);
      setPreviews(next);
      onChange(next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to upload image.");
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    const next = previews.filter((_, i) => i !== index);
    setPreviews(next);
    onChange(next);
  };

  const uploadInput = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      multiple={multiple}
      className="sr-only"
      disabled={uploading}
      onChange={handleFileChange}
    />
  );

  if (variant === "dropzone") {
    return (
      <label className="block cursor-pointer rounded-[24px] border border-dashed border-border bg-background-elevated p-4 transition hover:bg-border-subtle">
        <span className="relative grid min-h-56 place-items-center overflow-hidden rounded-2xl border border-border bg-background-card px-4 py-8 text-center">
          {uploading ? (
            <span className="flex flex-col items-center gap-3 text-text-secondary">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
              <span className="text-sm font-semibold">Uploading image…</span>
            </span>
          ) : previews.length > 0 ? (
            <span className="relative block h-full w-full">
              <img
                src={previews[0]}
                alt="Uploaded preview"
                className="max-h-56 w-full object-contain"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  removeImage(0);
                }}
                className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
                aria-label="Remove image"
              >
                <X className="h-4 w-4" />
              </button>
            </span>
          ) : (
            <span>
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-border-subtle text-primary">
                <ImagePlus className="h-7 w-7" />
              </span>
              <span className="mt-4 block text-base font-bold text-text">{label}</span>
              <span className="mt-2 block break-words text-sm leading-5 text-text-muted">
                {multiple ? "Choose images" : "Choose image"}
              </span>
            </span>
          )}
        </span>
        {uploadInput}
      </label>
    );
  }

  return (
    <div className="rounded-[24px] border border-dashed border-border bg-background-elevated p-4">
      {uploading ? (
        <div className="flex items-center gap-3 text-sm font-semibold text-text-secondary">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          Uploading image…
        </div>
      ) : previews.length > 0 ? (
        <div className="relative">
          <img
            src={previews[0]}
            alt="Uploaded preview"
            className="h-32 w-full rounded-2xl object-cover"
          />
          <button
            type="button"
            onClick={() => removeImage(0)}
            className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
            aria-label="Remove image"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full items-center gap-3 text-left"
        >
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-border-subtle text-primary">
            <ImagePlus className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-text">{label}</span>
            <span className="mt-1 block text-sm text-text-muted">Choose image files</span>
          </span>
        </button>
      )}
      {uploadInput}
    </div>
  );
}
