export type StreamPayment = {
    hasPaid?: boolean;
    status?: string | null;
    paymentId?: string | null;
};

export type StreamTicketOption = {
    id?: string;
    eventId?: string;
    name?: string;
    price?: string | number;
    currency?: string;
    earlyBirdEndAt?: string | null;
    seatsLimit?: number;
    seatsSold?: number;
};

export type StreamEventInfo = {
    id?: string;
    eventId?: string;
    userId?: string;
    title?: string;
    description?: string;
    coverImageUrl?: string;
    coverImageFileId?: string;
    creative_profile_id?: string;
    creative_names?: string | string[];
    startAt?: string;
    endAt?: string;
    status?: string;
    isLivestream?: boolean;
    streamPrice?: number | string;
    ticketOptions?: StreamTicketOption[];
    payment?: StreamPayment;
};

export type StreamDetails = {
    id?: string;
    eventId?: string;
    muxLiveStreamId?: string;
    status?: string;
    appStatus?: string;
    playbackPolicy?: string;
    activeAssetId?: string;
    recentAssetIds?: string[];
    createdAt?: string;
    updatedAt?: string;
    event?: StreamEventInfo;
    owner?: any;
};

export type RecordedAsset = {
    id?: string;
    muxAssetId?: string;
    status?: string;
    duration?: number;
    liveStreamId?: string;
    streamStatus?: string;
    playbackPolicy?: string;
    playbackId?: string;
    playbackIds?: Array<{
        id?: string;
        policy?: string;
    }>;
    event?: StreamEventInfo;
    createdAt?: string;
    updatedAt?: string;
};

export type PlaybackResponse = {
    isLive?: boolean;
    playbackPolicy?: string;
    playbackUrl?: string;
    playbackId?: string;
    payment?: StreamPayment;
    event?: StreamEventInfo;
    asset?: RecordedAsset;
    [key: string]: any;
};

export type PaymentResponse = {
    statusCode?: number;
    message?: string;
    data?: {
        id?: string;
        referenceType?: string;
        referenceId?: string;
        userId?: string;
        amount?: string | number;
        currency?: string;
        status?: string;
        provider?: string;
        providerPaymentId?: string | null;
        providerRaw?: any;
        idempotencyKey?: string;
        phone?: string;
        paymentCode?: string;
        createdAt?: string;
        updatedAt?: string;
    };
    [key: string]: any;
};

export type GiftResponse = {
    id?: string;
    status?: string;
    paymentStatus?: string;
    paymentId?: string;
    providerPaymentId?: string;
    streamId?: string;
    phoneNumber?: string;
    amount?: string | number;
    message?: string;
    createdAt?: string;
    payment?: {
        id?: string;
        status?: string;
        providerPaymentId?: string;
    };
    data?: {
        id?: string;
        status?: string;
        paymentStatus?: string;
        paymentId?: string;
        providerPaymentId?: string;
        streamId?: string;
        phoneNumber?: string;
        amount?: string | number;
        message?: string;
        createdAt?: string;
        payment?: {
            id?: string;
            status?: string;
            providerPaymentId?: string;
        };
        [key: string]: any;
    };
    [key: string]: any;
};

export type GiftStatsResponse = {
    totalGifts?: number;
    totalAmount?: number;
    topSenders?: Array<{
        userId?: string;
        phoneNumber?: string;
        phone?: string;
        giftCount?: number;
        totalAmount?: number;
        amount?: number;
        message?: string;
        createdAt?: string;
    }>;
    recentGifts?: Array<{
        id?: string;
        phoneNumber?: string;
        phone?: string;
        amount?: number | string;
        message?: string;
        createdAt?: string;
        status?: string;
    }>;
    data?: {
        totalGifts?: number;
        totalAmount?: number;
        topSenders?: Array<{
            userId?: string;
            phoneNumber?: string;
            phone?: string;
            giftCount?: number;
            totalAmount?: number;
            amount?: number;
            message?: string;
            createdAt?: string;
        }>;
        recentGifts?: Array<{
            id?: string;
            phoneNumber?: string;
            phone?: string;
            amount?: number | string;
            message?: string;
            createdAt?: string;
            status?: string;
        }>;
    };
    [key: string]: any;
};

export type AccessState =
    | "loading"
    | "error"
    | "payment-required"
    | "playback-ready"
    | "waiting-for-live";