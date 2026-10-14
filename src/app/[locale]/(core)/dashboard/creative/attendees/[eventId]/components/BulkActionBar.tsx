import { Download, Mail, RotateCw, Undo2 } from "lucide-react";
import { ActionButton } from "@/components/dashboard";

type BulkActionBarProps = {
  selectedCount: number;
  onClear: () => void;
};

export default function BulkActionBar({ selectedCount, onClear }: BulkActionBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-col gap-3 rounded-[24px] border border-primary/25 bg-primary/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm font-bold text-white">{selectedCount} selected</p>
      <div className="flex flex-wrap gap-2">
        <ActionButton type="button" variant="secondary"><RotateCw className="h-4 w-4" />Resend stream access</ActionButton>
        <ActionButton type="button" variant="secondary"><Mail className="h-4 w-4" />Send message</ActionButton>
        <ActionButton type="button" variant="secondary"><Download className="h-4 w-4" />Export selected</ActionButton>
        <ActionButton type="button" variant="secondary"><Undo2 className="h-4 w-4" />Refund selected</ActionButton>
        <ActionButton type="button" variant="secondary" onClick={onClear}>Clear</ActionButton>
      </div>
    </div>
  );
}
