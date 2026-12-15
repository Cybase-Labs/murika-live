export type EventFormat = "in_person" | "virtual" | "hybrid";
export type StreamAccessType = "free_for_everyone" | "paid_stream_access";
export type StreamSource = "device" | "app";
export type ReplayAvailability = "public" | "ticket_holders_only" | "paid_replay_access" | "private";
export type ReplayExpiry = "none" | "7_days" | "14_days" | "30_days" | "custom";
export type EventVisibility = "public" | "unlisted" | "private";
export type PublishingStatus = "draft" | "published";

export type CreateEventFormState = {
  title: string;
  shortDescription: string;
  description: string;
  category: string;
  eventTypeIds: string[];
  coverImage: string[];
  galleryImages: string[];
  date: string;
  startTime: string;
  format: EventFormat | "";
  location: {
    venueName: string;
    address: string;
    city: string;
    mapLink: string;
    capacity: string;
  };
  ticketing: {
    isPaid: boolean;
    currency: string;
    physicalTicket: {
      enabled: boolean;
      name: string;
      amount: string;
      quantity: string;
      salesEndDate: string;
    };
    streamAccess: {
      enabled: boolean;
      amount: string;
      limit: string;
      salesEndDate: string;
    };
  };
  livestream: {
    enabled: boolean;
    accessType: StreamAccessType;
    source: StreamSource;
    streamAmount: string;
    currency: string;
  };
  replay: {
    enabled: boolean;
    availability: ReplayAvailability;
    amount: string;
    currency: string;
    expiry: ReplayExpiry;
    customExpiryDate: string;
  };
  publishing: {
    visibility: EventVisibility;
    status: PublishingStatus;
  };
};

export type CreateEventErrors = Partial<Record<string, string>>;

export const defaultCreateEventState: CreateEventFormState = {
  title: "",
  shortDescription: "",
  description: "",
  category: "",
  eventTypeIds: [],
  coverImage: [],
  galleryImages: [],
  date: "",
  startTime: "",
  format: "virtual",
  location: {
    venueName: "",
    address: "",
    city: "Kigali",
    mapLink: "",
    capacity: "",
  },
  ticketing: {
    isPaid: true,
    currency: "RWF",
    physicalTicket: {
      enabled: false,
      name: "General Admission",
      amount: "",
      quantity: "",
      salesEndDate: "",
    },
    streamAccess: {
      enabled: true,
      amount: "",
      limit: "",
      salesEndDate: "",
    },
  },
  livestream: {
    enabled: true,
    accessType: "paid_stream_access",
    source: "app",
    streamAmount: "",
    currency: "RWF",
  },
  replay: {
    enabled: true,
    availability: "ticket_holders_only",
    amount: "",
    currency: "RWF",
    expiry: "30_days",
    customExpiryDate: "",
  },
  publishing: {
    visibility: "public",
    status: "draft",
  },
};

export function createEventPayload(form: CreateEventFormState) {
  const hasLocation = form.format === "in_person" || form.format === "hybrid";

  return {
    title: form.title,
    shortDescription: form.shortDescription,
    description: form.description,
    category: form.category,
    typeIds: form.eventTypeIds,
    coverImage: form.coverImage[0] ?? "",
    galleryImages: form.galleryImages,
    date: form.date,
    startTime: form.startTime,
    format: form.format,
    location: hasLocation
      ? {
          venueName: form.location.venueName,
          address: form.location.address,
          city: form.location.city,
          mapLink: form.location.mapLink,
          capacity: form.location.capacity,
        }
      : {
          venueName: "",
          address: "",
          city: "",
          mapLink: "",
          capacity: "",
        },
    ticketing: {
      isPaid: form.ticketing.isPaid,
      currency: form.ticketing.currency,
      physicalTicket: {
        enabled: form.ticketing.physicalTicket.enabled,
        name: form.ticketing.physicalTicket.name,
        amount: form.ticketing.physicalTicket.amount,
        quantity: form.ticketing.physicalTicket.quantity,
        salesEndDate: form.ticketing.physicalTicket.salesEndDate,
      },
      streamAccess: {
        enabled: form.ticketing.streamAccess.enabled,
        amount: form.ticketing.streamAccess.amount,
        limit: form.ticketing.streamAccess.limit,
        salesEndDate: form.ticketing.streamAccess.salesEndDate,
      },
    },
    livestream: {
      enabled: form.livestream.enabled,
      accessType: form.livestream.accessType,
      streamAmount: form.livestream.streamAmount,
      currency: form.livestream.currency,
    },
    replay: {
      enabled: form.replay.enabled,
      availability: form.replay.availability,
      amount: form.replay.amount,
      currency: form.replay.currency,
      expiry: form.replay.expiry === "custom" ? form.replay.customExpiryDate : form.replay.expiry,
    },
    publishing: {
      visibility: form.publishing.visibility,
      status: form.publishing.status,
    },
  };
}
