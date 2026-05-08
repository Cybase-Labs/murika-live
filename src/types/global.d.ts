// Global type declarations for third-party libraries

interface Window {
  gtag?: (
    command: 'config' | 'event' | 'js' | 'set',
    targetId: string | Date,
    config?: {
      page_path?: string;
      [key: string]: any;
    }
  ) => void;
  dataLayer?: any[];
}

