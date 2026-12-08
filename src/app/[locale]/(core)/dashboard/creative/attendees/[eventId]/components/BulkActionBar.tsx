import { Download } from "lucide-react";
import { ActionButton } from "@/components/dashboard";

type BulkActionBarProps = {
  selectedCount: number;
  onClear: () => void;
  onExport: () => void;
};

export default function BulkActionBar({ selectedCount, onClear, onExport }: BulkActionBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-primary/25 bg-primary/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm font-semibold text-text">{selectedCount} selected</p>
      <div className="flex flex-wrap gap-2">
        <ActionButton type="button" variant="secondary" onClick={onExport}><Download className="h-4 w-4" />Export selected</ActionButton>
        <ActionButton type="button" variant="secondary" onClick={onClear}>Clear</ActionButton>
      </div>
    </div>
  );
}
