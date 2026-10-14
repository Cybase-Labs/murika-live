import { CalendarDays, Download, FileArchive } from "lucide-react";
import { ActionButton, DataCard, TextInput } from "@/components/dashboard";

export default function ReceiptCenter() {
  return (
    <DataCard title="Receipt Center" description="Download statements and export receipts for your audience purchases.">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="From" type="date" />
          <TextInput label="To" type="date" />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
          <ActionButton type="button" variant="secondary">
            <CalendarDays className="h-4 w-4" />Monthly Statement
          </ActionButton>
          <ActionButton type="button" variant="secondary">
            <Download className="h-4 w-4" />Annual Statement
          </ActionButton>
          <ActionButton type="button">
            <FileArchive className="h-4 w-4" />Export All Receipts
          </ActionButton>
        </div>
      </div>
    </DataCard>
  );
}
