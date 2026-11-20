import { apiFetch } from "./client";
import type { PaymentResponse } from "../types";

export function payForStream(
    streamId: string,
    payload: {
        phone?: string;
        provider?: "irembo" | "mobile_money";
        paymentProvider?: "irembo" | "mobile_money";
        payment_provider?: "irembo" | "mobile_money";
        callbackUrl?: string;
        callback_url?: string;
        webhookUrl?: string;
        webhook_url?: string;
    } = {},
) {
    return apiFetch<PaymentResponse>(`/api/v1/events/streams/${streamId}/pay`, {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function pollPayment(paymentId: string) {
    return apiFetch<PaymentResponse>(`/api/v1/payments/poll/${paymentId}`);
}

/** Reads webhook-updated payment state without making another provider request. */
export function getPaymentStatus(paymentId: string) {
    return apiFetch<PaymentResponse>(`/api/v1/payments/status/${paymentId}`);
}
