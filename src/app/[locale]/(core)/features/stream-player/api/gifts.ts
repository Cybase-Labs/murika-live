import { apiFetch } from "./client";
import type { GiftResponse, GiftStatsResponse, PaymentResponse } from "../types";

export function sendStreamGift(
    streamId: string,
    body: {
        amount: number;
        phoneNumber: string;
        message?: string;
    },
) {
    return apiFetch<GiftResponse>("/api/v1/gifts", {
        method: "POST",
        body: JSON.stringify({
            streamId,
            phoneNumber: body.phoneNumber,
            amount: body.amount,
            message: body.message || undefined,
        }),
    });
}

export function getStreamGiftStats(streamId: string) {
    return apiFetch<GiftStatsResponse>(`/api/v1/gifts/stream/${streamId}/stats`);
}

export function pollGiftPayment(paymentId: string) {
    return apiFetch<PaymentResponse>(`/api/v1/payments/poll/${paymentId}`);
}