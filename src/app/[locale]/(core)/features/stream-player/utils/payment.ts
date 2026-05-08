import type { GiftResponse, PaymentResponse } from "../types";

export function getPaymentStatus(payment?: PaymentResponse | null) {
    return String(payment?.data?.status || payment?.status || "").toUpperCase();
}

export function getPaymentId(payment?: PaymentResponse | null) {
    return payment?.data?.id || payment?.id || "";
}

export function getGiftPaymentId(gift?: GiftResponse | null) {
    return (
        gift?.paymentId ||
        gift?.payment?.id ||
        gift?.data?.paymentId ||
        gift?.data?.payment?.id ||
        gift?.id ||
        gift?.data?.id ||
        ""
    );
}

export function getGiftStatus(gift?: GiftResponse | null) {
    return String(
        gift?.paymentStatus ||
        gift?.status ||
        gift?.payment?.status ||
        gift?.data?.paymentStatus ||
        gift?.data?.status ||
        gift?.data?.payment?.status ||
        "",
    ).toUpperCase();
}

export function isSuccessStatus(status: string) {
    return ["SUCCESS", "SUCCESSFUL", "PAID", "COMPLETED", "CONFIRMED"].includes(
        status.toUpperCase(),
    );
}

export function isFailedStatus(status: string) {
    return [
        "FAILED",
        "FAILURE",
        "CANCELLED",
        "CANCELED",
        "EXPIRED",
        "DECLINED",
        "REJECTED",
        "REFUNDED",
    ].includes(status.toUpperCase());
}