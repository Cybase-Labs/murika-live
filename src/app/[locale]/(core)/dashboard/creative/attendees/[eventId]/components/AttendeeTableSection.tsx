"use client";

import { Eye } from "lucide-react";
import { ActionButton, DataCard, StatusBadge } from "@/components/dashboard";
import type { EventAttendee } from "@/lib/dashboard/mock-attendees";
import { accessTone, labelize, paymentTone, watchTone } from "./attendee-utils";
import BulkActionBar from "./BulkActionBar";
import Pagination from "./Pagination";

type AttendeeTableSectionProps = {
  attendees: EventAttendee[];
  selectedIds: string[];
  onSelectedIdsChange: (ids: string[]) => void;
  onExportSelected: () => void;
  onViewDetails: (attendee: EventAttendee) => void;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
};

export default function AttendeeTableSection({
  attendees,
  selectedIds,
  onSelectedIdsChange,
  onExportSelected,
  onViewDetails,
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: AttendeeTableSectionProps) {
  const allVisibleSelected = attendees.length > 0 && attendees.every((attendee) => selectedIds.includes(attendee.id));

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      onSelectedIdsChange(selectedIds.filter((id) => !attendees.some((attendee) => attendee.id === id)));
      return;
    }

    onSelectedIdsChange(Array.from(new Set([...selectedIds, ...attendees.map((attendee) => attendee.id)])));
  };

  const toggleOne = (id: string) => {
    onSelectedIdsChange(
      selectedIds.includes(id)
        ? selectedIds.filter((selectedId) => selectedId !== id)
        : [...selectedIds, id],
    );
  };

  return (
    <DataCard title="Stream Audience List" description="Paginated livestream viewers and access records.">
      <div className="space-y-4">
        <BulkActionBar selectedCount={selectedIds.length} onClear={() => onSelectedIdsChange([])} onExport={onExportSelected} />

        <div className="dashboard-card-flat hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[980px] border-collapse text-left text-sm">
            <thead className="bg-background-elevated text-xs uppercase tracking-[0.12em] text-text-secondary">
              <tr>
                <th className="px-4 py-3">
                  <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} />
                </th>
                <th className="px-4 py-3">Viewer</th>
                <th className="px-4 py-3">Access</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Watch</th>
                <th className="px-4 py-3">IDs</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {attendees.map((attendee) => (
                <tr key={attendee.id} className="align-top transition hover:bg-background-elevated/60">
                  <td className="px-4 py-4">
                    <input type="checkbox" checked={selectedIds.includes(attendee.id)} onChange={() => toggleOne(attendee.id)} />
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-bold text-text">{attendee.name}</p>
                    <p className="mt-1 text-text-muted">{attendee.email}</p>
                    <p className="mt-1 text-text-muted">{attendee.phone}</p>
                  </td>
                  <td className="px-4 py-4"><StatusBadge label={attendee.accessType} tone={accessTone(attendee.accessType)} /></td>
                  <td className="px-4 py-4"><StatusBadge label={attendee.paymentStatus} tone={paymentTone(attendee.paymentStatus)} /></td>
                  <td className="px-4 py-4"><StatusBadge label={labelize(attendee.watchStatus)} tone={watchTone(attendee.watchStatus)} /></td>
                  <td className="px-4 py-4">
                    <p className="font-mono text-xs text-text-secondary">{attendee.ticketId}</p>
                    <p className="mt-1 font-mono text-xs text-text-muted">{attendee.transactionId || "No transaction"}</p>
                  </td>
                  <td className="px-4 py-4">
                    <AttendeeActions
                      onViewDetails={() => {
                        onViewDetails(attendee);
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 lg:hidden">
          {attendees.map((attendee) => (
            <div key={attendee.id} className="rounded-2xl border border-border bg-background-elevated p-4">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(attendee.id)}
                  onChange={() => toggleOne(attendee.id)}
                  className="mt-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-text">{attendee.name}</p>
                  <p className="mt-1 break-all text-sm text-text-muted">{attendee.email}</p>
                  <p className="mt-1 text-sm text-text-muted">{attendee.phone}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <StatusBadge label={attendee.accessType} tone={accessTone(attendee.accessType)} />
                    <StatusBadge label={attendee.paymentStatus} tone={paymentTone(attendee.paymentStatus)} />
                    <StatusBadge label={labelize(attendee.watchStatus)} tone={watchTone(attendee.watchStatus)} />
                  </div>
                  <div className="mt-3">
                    <AttendeeActions
                      onViewDetails={() => {
                        onViewDetails(attendee);
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {attendees.length === 0 && (
          <div className="dashboard-card-flat p-8 text-center text-sm text-text-secondary">
            No viewers match the current filters.
          </div>
        )}

        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </div>
    </DataCard>
  );
}

function AttendeeActions({
  onViewDetails,
}: {
  onViewDetails: () => void;
}) {
  return <ActionButton type="button" variant="secondary" onClick={onViewDetails}><Eye className="h-4 w-4" />View details</ActionButton>;
}
