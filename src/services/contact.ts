import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export interface ContactPayload {
  name: string;
  email: string;
  phone_number?: string;
  message: string;
}

/**
 * Submit contact form (name, email, phone_number, message).
 */
export async function submitContact(payload: ContactPayload): Promise<void> {
  const { data } = await axios.post<void>(
    `${API_BASE_URL}/v1/contact`,
    {
      name: payload.name,
      email: payload.email,
      ...(payload.phone_number?.trim() && { phone_number: payload.phone_number.trim() }),
      message: payload.message,
    },
    {
      headers: { 'Content-Type': 'application/json' },
    }
  );
  return data;
}
