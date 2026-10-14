import { ActionButton, SelectInput } from "@/components/dashboard";

type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
};

export default function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col gap-4 rounded-[24px] border border-white/10 bg-white/[0.035] p-4 md:flex-row md:items-end md:justify-between">
      <p className="text-sm font-semibold text-zinc-400">
        Showing {start}-{end} of {total} viewers · Page {page} of {totalPages}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <SelectInput
          label="Items per page"
          value={String(pageSize)}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          options={[
            { label: "10", value: "10" },
            { label: "25", value: "25" },
            { label: "50", value: "50" },
          ]}
        />
        <div className="flex gap-2">
          <ActionButton type="button" variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            Previous
          </ActionButton>
          <ActionButton type="button" variant="secondary" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            Next
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
