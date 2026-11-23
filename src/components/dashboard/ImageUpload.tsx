"use client";

import { useState } from "react";
import { ImagePlus, X } from "lucide-react";

type ImageUploadProps = {
  label: string;
  multiple?: boolean;
  files: string[];
  onChange: (files: string[]) => void;
  variant?: "compact" | "dropzone";
};

export default function ImageUpload({
  label,
  multiple = false,
  files,
  onChange,
  variant = "compact",
}: ImageUploadProps) {
  const [previewUrls, setPreviewUrls] = useState<string[]>(files);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    const newUrls: string[] = [];
    
    selectedFiles.forEach((file) => {
      const url = URL.createObjectURL(file);
      newUrls.push(url);
    });

    setPreviewUrls(newUrls);
    onChange(newUrls);
  };

  const removeImage = (index: number) => {
    const newUrls = previewUrls.filter((_, i) => i !== index);
    const newFiles = files.filter((_, i) => i !== index);
    setPreviewUrls(newUrls);
    onChange(newFiles);
  };

  if (variant === "dropzone") {
    return (
      <label className="block cursor-pointer rounded-3xl border border-dashed border-white/15 bg-white/[0.035] p-4 transition hover:bg-white/[0.055]">
        <span className="grid min-h-56 place-items-center rounded-2xl border border-white/10 bg-black/10 px-4 py-8 text-center">
          {previewUrls.length > 0 ? (
            <div className="relative w-full h-full">
              <img 
                src={previewUrls[0]} 
                alt="Preview" 
                className="max-h-56 w-full object-contain rounded-xl"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  removeImage(0);
                }}
                className="absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <span>
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-xl bg-white/[0.07] text-primary">
                <ImagePlus className="h-7 w-7" />
              </span>
              <span className="mt-4 block text-base font-bold text-white">{label}</span>
              <span className="mt-2 block break-words text-sm leading-5 text-zinc-400">
                {multiple ? "Choose images" : "Choose image"}
              </span>
            </span>
          )}
        </span>
        <input
          type="file"
          accept="image/*"
          multiple={multiple}
          className="sr-only"
          onChange={handleFileChange}
        />
      </label>
    );
  }

  return (
    <label className="block cursor-pointer rounded-3xl border border-dashed border-white/15 bg-white/[0.035] p-4 transition hover:bg-white/[0.055]">
      {previewUrls.length > 0 ? (
        <div className="relative">
          <img 
            src={previewUrls[0]} 
            alt="Preview" 
            className="h-32 w-full object-cover rounded-2xl"
          />
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              removeImage(0);
            }}
            className="absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <span className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/[0.07] text-primary">
            <ImagePlus className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-white">{label}</span>
            <span className="mt-1 block text-sm text-zinc-400">
              Choose image files
            </span>
          </span>
        </span>
      )}
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        onChange={handleFileChange}
      />
    </label>
  );
}
