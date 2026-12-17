import type {
  AudienceDashboardSummary,
  AudiencePayment,
  AudiencePaymentStatus,
  AudiencePaymentType,
  AudienceStreamAccessStatus,
  AudienceStreamPaymentStatus,
  AudienceTicket,
} from "@/lib/dashboard/audience-types";
import { apiClient } from "@/services/profile";

type PaginatedResponse<T> = {
  data: T[];
  page: number;
  totalPages: number;
  hasNextPage: boolean;
};

type BackendEvent = {
  id?: string;
  title?: string;
  coverImageUrl?: string | null;
  startAt?: string | null;
  endAt?: string | null;
  organizer?: { name?: string | null } | null;
  creativeNames?: string | null;
};

type BackendTicket = {
  id: string;
  referenceId?: string | null;
  event?: BackendEvent | null;
  livestream?: { appStatus?: string | null } | null;
  payment: {
    amount: number;
    currency?: string | null;
    status: string;
    paymentMethod?: string | null;
    provider?: string | null;
    paymentCode?: string | null;
    createdAt?: string | null;
  };
  invoice?: { invoiceNumber?: string | null } | null;
};

type BackendPayment = {
  id: string;
  type: string;
  referenceId?: string | null;
  title?: string | null;
  eventId?: string | null;
  amount: number;
  currency?: string | null;
  status: string;
  paymentMethod?: string | null;
  createdAt?: string | null;
  receipt?: {
    invoiceNumber?: string | null;
  } | null;
};

type BackendRecentPayment = {
  id: string;
  type: string;
  referenceId?: string | null;
  title?: string | null;
  eventId?: string | null;
  amount: number;
  currency?: string | null;
  status: string;
  paymentMethod?: string | null;
  createdAt?: string | null;
  receipt?: {
    invoiceNumber?: string | null;
  } | null;
};

export type FollowedCreatorRecord = {
  id: string;
  organiserUserId: string;
  creativeProfileId?: string | null;
  name: string;
  username?: string | null;
  stageName?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  location?: string | null;
  isVerified?: boolean;
  followedAt: string;
};

export type FollowerRecord = {
  id: string;
  followerUserId: string;
  profileId?: string | null;
  name: string;
  username?: string | null;
  stageName?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  location?: string | null;
  isVerified?: boolean;
  followedAt: string;
};

export type CreatorSuggestionRecord = {
  userId: string;
  profileId: string;
  username: string;
  name: string;
  stageName?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  location?: string | null;
  isVerified?: boolean;
  rating?: number | null;
  isFollowing: boolean;
};

export type AudienceReminderRecord = {
  id: string;
  streamId: string;
  eventId: string;
  title: string;
  description?: string | null;
  coverImageUrl?: string | null;
  startAt?: string | null;
  endAt?: string | null;
  location?: string | null;
  format?: string | null;
  isLivestream: boolean;
  isLive: boolean;
  isEnded: boolean;
  startsInMs?: number | null;
  saveReplay: boolean;
  notifyMeCount: number;
  savedAt: string;
};

export type RecommendedBackendEvent = {
  id: string;
  title: string;
  description?: string | null;
  startAt?: string | null;
  coverImageUrl?: string | null;
  creative_names?: string | null;
  organiserUserId?: string;
  creative_profile_id?: string | null;
  streamPrice?: number | string | null;
  ticketMode?: string;
  format?: string;
  isLivestream?: boolean;
};

export async function getFollowedCreators(): Promise<FollowedCreatorRecord[]> {
  const response = await apiClient.get<{ data: FollowedCreatorRecord[] }>("/events/audience/followed-creators");
  return Array.isArray(response.data.data) ? response.data.data : [];
}

export async function getFollowers(): Promise<FollowerRecord[]> {
  const response = await apiClient.get<{ data: FollowerRecord[] }>("/events/audience/followers");
  return Array.isArray(response.data.data) ? response.data.data : [];
}

export async function followCreator(creatorUserId: string) {
  const response = await apiClient.post<{ data: { organiserUserId: string } }>(`/events/audience/creators/${creatorUserId}/follow`);
  return response.data.data;
}

export async function unfollowCreator(creatorUserId: string) {
  const response = await apiClient.delete<{ data: { organiserUserId: string; following: false } }>(`/events/audience/creators/${creatorUserId}/follow`);
  return response.data.data;
}

export async function getCreatorSuggestions(limit = 6): Promise<CreatorSuggestionRecord[]> {
  const response = await apiClient.get<{ data: CreatorSuggestionRecord[] }>("/events/audience/creator-suggestions", { params: { limit } });
  return Array.isArray(response.data.data) ? response.data.data : [];
}

export async function getAudienceReminders(): Promise<AudienceReminderRecord[]> {
  const response = await apiClient.get<{ data: AudienceReminderRecord[] }>("/events/audience/reminders");
  return Array.isArray(response.data.data) ? response.data.data : [];
}

export async function removeAudienceReminder(streamId: string) {
  const response = await apiClient.delete<{ data: { streamId: string; isNotifyMeEnabled: boolean } }>(
    `/events/audience/reminders/${streamId}`,
  );
  return response.data.data;
}

export async function getRecommendedEvents(page = 1, limit = 6): Promise<RecommendedBackendEvent[]> {
  const response = await apiClient.get<{ data: RecommendedBackendEvent[] }>("/events/audience/recommended-events", { params: { page, limit } });
  return Array.isArray(response.data.data) ? response.data.data : [];
}

function mapPaymentStatus(status: string): AudiencePaymentStatus {
  switch (status.toUpperCase()) {
    case "SUCCESS":
      return "paid";
    case "PENDING":
      return "pending";
    case "FAILED":
      return "failed";
    case "REFUNDED":
      return "refunded";
    default:
      throw new Error(`Unsupported audience payment status: ${status}`);
  }
}

function mapTicketPaymentStatus(status: string): AudienceStreamPaymentStatus {
  return mapPaymentStatus(status);
}

function formatPaymentMethod(value?: string | null) {
  if (!value) return "Payment method unavailable";

  const knownMethods: Record<string, string> = {
    MOBILE_MONEY: "Mobile money",
    MTN_MOMO: "MTN MoMo",
    AIRTEL_MONEY: "Airtel Money",
    IREMBO: "IremboPay",
    BANK_TRANSFER: "Bank transfer",
  };
  return knownMethods[value.toUpperCase()] ??
    value.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function localEventDateParts(value?: string | null) {
  if (!value) return { eventDate: "", eventTime: "" };

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { eventDate: "", eventTime: "" };

  const pad = (part: number) => String(part).padStart(2, "0");
  return {
    eventDate: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    eventTime: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

function mapTicketStatus(
  paymentStatus: AudienceStreamPaymentStatus,
  streamStatus: string | null | undefined,
  startAt?: string | null,
  endAt?: string | null,
): AudienceStreamAccessStatus {
  if (paymentStatus !== "paid") return paymentStatus;

  const status = streamStatus?.toLowerCase();
  if (status === "live") return "live_available";
  if (status === "ended" || status === "completed") return "completed";

  const now = Date.now();
  const start = startAt ? new Date(startAt).getTime() : Number.NaN;
  const end = endAt ? new Date(endAt).getTime() : Number.NaN;
  if (Number.isFinite(start) && start > now) return "upcoming";
  if (Number.isFinite(end) && end < now) return "completed";
  if (status === "scheduled" || status === "idle") return "upcoming";
  return "active";
}

function mapPaymentType(type: string): AudiencePaymentType {
  switch (type.toUpperCase()) {
    case "LIVE":
    case "LIVESTREAM":
      return "stream";
    case "GIFT":
      return "gift";
    case "VOD":
      return "vod";
    default:
      throw new Error(`Unsupported audience payment type: ${type}`);
  }
}

function mapPayment(
  payment: BackendPayment | BackendRecentPayment,
): AudiencePayment {
  const paymentType = mapPaymentType(payment.type);
  const paymentStatus = mapPaymentStatus(payment.status);
  const eventId =
    payment.eventId || (paymentType === "stream" ? payment.referenceId : "") || "";

  return {
    id: payment.id,
    eventId,
    eventSlug: eventId,
    eventTitle: payment.title || "Event details unavailable",
    paymentType,
    amount: Number(payment.amount),
    currency: payment.currency || "RWF",
    paymentMethod: formatPaymentMethod(payment.paymentMethod),
    paymentStatus,
    transactionId: payment.id,
    receiptNumber: payment.receipt?.invoiceNumber || "",
    receiptUrl: "",
    paidAt: payment.createdAt || "",
    refund: {
      status: paymentStatus === "refunded" ? "completed" : "none",
      requestedAt: null,
      completedAt: null,
      reason: "",
    },
    publicEventUrl: eventId ? `/browse/events/${eventId}` : "",
  };
}

async function getAllPages<T>(endpoint: string): Promise<T[]> {
  const results: T[] = [];
  let page = 1;

  while (true) {
    const response = await apiClient.get<PaginatedResponse<T>>(
      `/events/audience/${endpoint}`,
      { params: { page, limit: 100 } },
    );
    const payload = response.data;
    if (
      !Array.isArray(payload.data) ||
      !Number.isInteger(payload.totalPages) ||
      payload.totalPages < 0 ||
      typeof payload.hasNextPage !== "boolean"
    ) {
      throw new Error(`Unexpected response from audience ${endpoint} endpoint`);
    }

    results.push(...payload.data);
    if (!payload.hasNextPage || page >= payload.totalPages) break;
    page += 1;
  }

  return results;
}

export async function getAudienceTickets(): Promise<AudienceTicket[]> {
  const records = await getAllPages<BackendTicket>("tickets");

  return records.map<AudienceTicket>((record) => {
    const paymentStatus = mapTicketPaymentStatus(record.payment.status);
    const eventId = record.event?.id || record.referenceId || "";
    const eventDate = localEventDateParts(record.event?.startAt);

    return {
      id: record.id,
      eventId,
      eventSlug: eventId,
      eventTitle: record.event?.title || "Event details unavailable",
      organizerName:
        record.event?.organizer?.name || record.event?.creativeNames || undefined,
      coverImage: record.event?.coverImageUrl || "",
      ...eventDate,
      accessType: "stream",
      paymentStatus,
      ticketStatus: mapTicketStatus(
        paymentStatus,
        record.livestream?.appStatus,
        record.event?.startAt,
        record.event?.endAt,
      ),
      amountPaid: Number(record.payment.amount),
      currency: record.payment.currency || "RWF",
      paymentMethod: formatPaymentMethod(record.payment.paymentMethod || record.payment.provider),
      receiptUrl: "",
      receiptNumber: record.invoice?.invoiceNumber || "",
      purchasedAt: record.payment.createdAt || "",
    };
  });
}

export async function getAudiencePayments(): Promise<AudiencePayment[]> {
  const records = await getAllPages<BackendPayment>("payments");
  return records.map(mapPayment);
}

export async function getAudienceRecentPayments(limit = 4): Promise<AudiencePayment[]> {
  const response = await apiClient.get<{ data: BackendRecentPayment[] }>(
    "/events/audience/recent-payments",
    { params: { limit } },
  );
  if (!Array.isArray(response.data.data)) {
    throw new Error("Unexpected response from audience recent-payments endpoint");
  }
  return response.data.data.map(mapPayment);
}

export async function getAudienceDashboardSummary(): Promise<AudienceDashboardSummary> {
  const response = await apiClient.get<{
    data: {
      activeStreamAccess: number;
      upcomingStreams: number;
      liveNow: number;
      totalSpent: { amount: number; currency?: string | null };
    };
  }>("/events/audience/overview");
  const data = response.data.data;
  if (!data || !data.totalSpent) {
    throw new Error("Unexpected response from audience overview endpoint");
  }

  return {
    activeStreamAccess: Number(data.activeStreamAccess),
    upcomingStreams: Number(data.upcomingStreams),
    liveAccessAvailable: Number(data.liveNow),
    totalSpent: Number(data.totalSpent.amount),
    currency: data.totalSpent.currency || "RWF",
  };
}
