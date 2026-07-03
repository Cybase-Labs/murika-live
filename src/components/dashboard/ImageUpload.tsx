import { ImagePlus } from "lucide-react";

type ImageUploadProps = {
  label: string;
  multiple?: boolean;
  files: string[];
  onChange: (files: string[]) => void;
};

export default function ImageUpload({ label, multiple = false, files, onChange }: ImageUploadProps) {
  return (
    <label className="block rounded-2xl border border-dashed border-white/15 bg-white/[0.035] p-4 transition hover:bg-white/[0.055]">
      <span className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.07] text-primary">
          <ImagePlus className="h-5 w-5" />
        </span>
        <span>
          <span className="block text-sm font-bold text-white">{label}</span>
          <span className="mt-1 block text-sm text-zinc-500">
            {files.length > 0 ? files.join(", ") : "Choose image files"}
          </span>
        </span>
      </span>
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          const selectedFiles = Array.from(event.target.files ?? []).map((file) => file.name);
          onChange(selectedFiles);
        }}
      />
    </label>
  );
}
