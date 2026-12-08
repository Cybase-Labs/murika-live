import axios from 'axios';
import { normalizeApiError } from '@/lib/api-error';

axios.interceptors.response.use(
  response => response,
  error => Promise.reject(normalizeApiError(error))
);

export const DEFAULT_API_BASE_URL = 'https://api.murika.rw/api';
export const DEFAULT_API_FILE_URL = 'https://files.murika.rw/api';
export const DEFAULT_API_APP_URL = 'https://murika.live';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL;

export const API_FILE_URL = process.env.NEXT_PUBLIC_API_FILE_URL || DEFAULT_API_FILE_URL;

export const API_APP_URL = process.env.NEXT_PUBLIC_API_APP_URL || DEFAULT_API_APP_URL;
