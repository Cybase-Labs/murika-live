const GENERIC_AXIOS_MESSAGE = /^Request failed with status code \d+$/;
const MAX_MESSAGE_LENGTH = 500;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toReadableString = (value: unknown, depth = 0): string => {
  if (depth > 3) return '';

  if (typeof value === 'string') {
    const message = value.replace(/\s+/g, ' ').trim();
    return message.length <= MAX_MESSAGE_LENGTH && !message.includes('<') ? message : '';
  }

  if (Array.isArray(value)) {
    return value
      .map(item => toReadableString(item, depth + 1))
      .filter(Boolean)
      .join('; ');
  }

  if (isRecord(value)) {
    if ('message' in value) {
      return toReadableString(value.message, depth + 1);
    }

    if (isRecord(value.constraints)) {
      return Object.values(value.constraints)
        .map(constraint => toReadableString(constraint, depth + 1))
        .filter(Boolean)
        .join('; ');
    }
  }

  return '';
};

const getResponseData = (error: unknown): unknown => {
  if (!isRecord(error) || !isRecord(error.response)) return undefined;
  return error.response.data;
};

const getServerApiErrorMessage = (error: unknown): string => {
  const responseData = getResponseData(error);

  if (isRecord(responseData)) {
    const message = toReadableString(responseData.message);
    if (message) return message;

    if (isRecord(responseData.data)) {
      return toReadableString(responseData.data.message);
    }

    return '';
  }

  return toReadableString(responseData);
};

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  const serverMessage = getServerApiErrorMessage(error);
  if (serverMessage) return serverMessage;

  const errorMessage = error instanceof Error ? error.message.trim() : '';
  if (
    errorMessage &&
    errorMessage !== 'Network Error' &&
    !GENERIC_AXIOS_MESSAGE.test(errorMessage)
  ) {
    return errorMessage;
  }

  if (errorMessage === 'Network Error') {
    return 'Unable to connect to the server. Please check your connection and try again.';
  }

  return fallback;
}

export function isMissingProfileError(error: unknown): boolean {
  const status = (error as any)?.response?.status;
  const message = String(
    (error as any)?.response?.data?.message ?? (error as any)?.message ?? ""
  );
  return (
    status === 404 ||
    /client profile not found|profile not found|failed to fetch client profile/i.test(
      message
    )
  );
}

export function normalizeApiError<T>(error: T): T {
  if (error instanceof Error) {
    const serverMessage = getServerApiErrorMessage(error);
    if (serverMessage) {
      error.message = serverMessage;
    }
  }

  return error;
}
