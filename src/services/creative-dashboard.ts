import { apiClient } from "@/services/profile";

export type PageResult<T> = { data: T[]; page: number; limit: number; total: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
export type CreativeOverview = { priorityLivestream: any | null; stats: { totalLivestreams: number; upcomingLivestreams: number; totalViewers: number; totalRevenue: number; totalAccessSold: number; liveReady: number; currency: string } };
export type CreativeAnalytics = { summary: CreativeOverview["stats"]; financials: { monthlyGross: number; refundedTotal: number; payoutRequested: number; payoutPaid: number; availableGross: number; currency: string }; eventBreakdown: Array<{ eventId: string; title: string; startAt?: string | null; status: string; viewers: number; accessSold: number; revenue: number; currency: string; replayEnabled: boolean; replayAvailable: boolean }> };
export type CreativePayout = { id: string; status: string; requestedAmount: number; paidAmount: number; remainingAmount: number; currency: string; rejectionReason?: string | null; transactionReference?: string | null; requestedAt: string; processedAt?: string | null; event?: { id: string; title: string; coverImageUrl?: string | null } | null };
export type CreativeAttendee = { id: string; userId: string; phone?: string | null; user?: { id: string; names?: string | null; email?: string | null; phone?: string | null } | null; successfulPayments: number; totalPaid: number; currency: string; latestPayment?: { id: string; paymentMethod?: string; provider?: string; paidAt?: string; status: string } | null; event?: { id: string; title: string; startAt?: string; endAt?: string } | null };
export type RegisteredAttendee = { id: string; userId?: string | null; name: string; email?: string | null; phone?: string | null; paymentStatus: string; amountPaid: number; currency: string; transactionId?: string | null; purchasedAt?: string; checkedInAt?: string | null; checkInStatus: string; watchStatus: string };
export type EventAttendancePage = PageResult<RegisteredAttendee> & { event: { id: string; title: string; startAt?: string | null; endAt?: string | null }; summary: { total: number; paid: number; pending: number; refunded: number; checkedIn: number } };
export type CreativeEarningPayment = {
  id: string;
  paymentId?: string | null;
  type: "stream" | "gift";
  eventId?: string | null;
  eventTitle: string;
  userId?: string | null;
  payerName?: string | null;
  payerEmail?: string | null;
  payerPhone?: string | null;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string;
  provider?: string | null;
  paymentCode?: string | null;
  message?: string | null;
  stars?: number | null;
  createdAt?: string | null;
};
export type CreativeEarningsPayments = {
  summary: {
    completedCount: number;
    completedAmount: number;
    failedCount: number;
    failedAmount: number;
    giftingCount: number;
    giftingAmount: number;
    currency: string;
  };
  completed: CreativeEarningPayment[];
  failed: CreativeEarningPayment[];
  gifting: CreativeEarningPayment[];
};

export async function getCreativeOverview() {
  const { data } = await apiClient.get<{ data: CreativeOverview }>("/events/creative/overview");
  return data.data;
}

export async function getCreativeEventDetails(eventId: string) {
  const { data } = await apiClient.get<{ data: any }>(`/events/creative/events/${eventId}`);
  return data.data;
}

export async function getCreativeAnalytics() {
  const { data } = await apiClient.get<{ data: CreativeAnalytics }>("/events/creative/analytics");
  return data.data;
}

export async function getCreativeEarningsPayments() {
  const { data } = await apiClient.get<{ data: CreativeEarningsPayments }>("/events/creative/earnings/payments");
  return data.data;
}

export async function getCreativePayouts(params: { page?: number; limit?: number; status?: string } = {}) {
  const { data } = await apiClient.get<PageResult<CreativePayout>>("/events/creative/payouts", { params });
  return data;
}

export async function getCreativePayoutDetails(payoutId: string) {
  const { data } = await apiClient.get<{ data: CreativePayout }>(`/events/creative/payouts/${payoutId}`);
  return data.data;
}

export async function requestCreativePayout(eventId: string) {
  const { data } = await apiClient.post<{ data: CreativePayout }>(`/events/creative/events/${eventId}/payout`);
  return data.data;
}

export async function getCreativeAttendees(eventId: string, params: { page?: number; limit?: number; search?: string; dateFrom?: string; dateTo?: string } = {}) {
  const { data } = await apiClient.get<PageResult<CreativeAttendee>>(`/events/creative/events/${eventId}/attendees`, { params });
  return data;
}

export async function getAllCreativeAttendees(eventId: string) {
  const attendees: CreativeAttendee[] = [];
  let page = 1;
  while (true) {
    const result = await getCreativeAttendees(eventId, { page, limit: 100 });
    attendees.push(...result.data);
    if (!result.hasNextPage || page >= result.totalPages) return { ...result, data: attendees };
    page += 1;
  }
}

export async function getEventAttendance(eventId: string, params: { page?: number; limit?: number; search?: string; dateFrom?: string; dateTo?: string } = {}) {
  const { data } = await apiClient.get<EventAttendancePage>(`/events/creative/events/${eventId}/attendance`, { params });
  return data;
}

export async function getAllEventAttendance(eventId: string) {
  const pages: RegisteredAttendee[] = [];
  let page = 1;
  let result: EventAttendancePage;
  do {
    result = await getEventAttendance(eventId, { page, limit: 100 });
    pages.push(...result.data);
    page += 1;
  } while (result.hasNextPage && page <= result.totalPages);
  return { ...result, data: pages };
}

export async function getAudienceReplays(params: { page?: number; limit?: number; status?: string } = {}) {
  const { data } = await apiClient.get<PageResult<any>>("/events/audience/replays", { params });
  return data;
}
