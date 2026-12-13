import { apiFetch } from './client';
import type { GiftResponse, GiftStatsResponse, PaymentResponse } from '../types';

export function sendStreamGift(
  streamId: string,
  body: {
    amount: number;
    phoneNumber?: string;
    message?: string;
    provider?: 'irembo' | 'mobile_money';
  }
) {
  return apiFetch<GiftResponse>('/api/v1/gifts', {
    method: 'POST',
    body: JSON.stringify({
      streamId,
      phoneNumber: body.phoneNumber || undefined,
      amount: body.amount,
      message: body.message || undefined,
      provider: body.provider,
    }),
  });
}

export function getStreamGiftStats(streamId: string) {
  return apiFetch<GiftStatsResponse>(`/api/v1/gifts/stream/${streamId}/stats`);
}

export function getStreamGifts(streamId: string, page = 1, limit = 50) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return apiFetch<{
    data?: GiftResponse[] | Record<string, any>;
    gifts?: GiftResponse[];
    items?: GiftResponse[];
    rows?: GiftResponse[];
    results?: GiftResponse[];
    [key: string]: any;
  }>(`/api/v1/gifts/stream/${streamId}?${params.toString()}`);
}

export function pollGiftPayment(paymentId: string) {
  return apiFetch<PaymentResponse>(`/api/v1/payments/status/${paymentId}`);
}
