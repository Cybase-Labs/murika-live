import { apiFetch } from "./client";
import type { PaymentResponse } from "../types";

export function payForStream(streamId: string, phone: string) {
    return apiFetch<PaymentResponse>(`/api/v1/events/streams/${streamId}/pay`, {
        method: "POST",
        body: JSON.stringify({ phone }),
    });
}

export function pollPayment(paymentId: string) {
    return apiFetch<PaymentResponse>(`/api/v1/payments/poll/${paymentId}`);
}