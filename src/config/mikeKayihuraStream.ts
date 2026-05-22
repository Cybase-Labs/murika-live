export const MIKE_KAYIHURA_STREAM_ID = "d12fd76b-b1fd-42f0-a1bd-89d3434fd38a";
export const MIKE_KAYIHURA_EVENT_ID = "6654287b-c6dc-4d68-8c30-3158e0840c21";
export const MIKE_KAYIHURA_PROFILE_IMAGE_URL =
  "https://files.murika.rw/api/v1/files/stream/id/b804332d-251b-488b-9271-889bea00dc70";

export const MIKE_KAYIHURA_EVENT_TITLE = "Intwaza Concert";
export const MIKE_KAYIHURA_ORGANIZER_NAME = "Mike Ntwaza Kayihura";
export const MIKE_KAYIHURA_EVENT_DESCRIPTION =
  "Watch Intwaza Concert by Mike Ntwaza Kayihura live on Murika. Stream the performance, get reminders, and follow the concert experience from anywhere.";

export const MIKE_KAYIHURA_STREAM_PATH =
  `/en/browse/streams/${MIKE_KAYIHURA_STREAM_ID}/player?autoplay=1&eventId=${MIKE_KAYIHURA_EVENT_ID}`;
export const MIKE_KAYIHURA_STREAM_URL = `https://murika.live${MIKE_KAYIHURA_STREAM_PATH}`;

export function isMikeKayihuraStream(streamId?: string, eventId?: string) {
  return streamId === MIKE_KAYIHURA_STREAM_ID || eventId === MIKE_KAYIHURA_EVENT_ID;
}
