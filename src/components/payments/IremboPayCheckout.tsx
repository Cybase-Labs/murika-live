'use client';

import { API_BASE_URL } from '@/config/api';
import { useEffect } from 'react';

const IREMBO_PAY_PUBLIC_KEY = process.env.NEXT_PUBLIC_IREMBO_PAY_PUBLIC_KEY || '';
const IREMBO_PAY_SCRIPT_URL = process.env.NEXT_PUBLIC_IREMBO_PAY_SCRIPT_URL || '';

type IremboPayCallback = (payload: any) => void;

type OpenIremboPayWidgetOptions = {
  invoiceNumber: string;
  publicKey?: string;
  onSuccess: IremboPayCallback;
  onError: IremboPayCallback;
  onDebug?: (message: string, payload?: any) => void;
};

type IremboPayCheckoutProps = OpenIremboPayWidgetOptions & {
  active: boolean;
};

declare global {
  interface Window {
    IremboPay?: {
      locale?: {
        EN?: string;
        FR?: string;
        RW?: string;
      };
      initiate: (options: {
        publicKey: string;
        invoiceNumber: string;
        locale?: string;
        callback?: (error: any, response: any) => void;
      }) => void;
      closeModal?: () => void;
    };
    __iremboPayScriptPromise?: Promise<void>;
  }
}

export function getIremboPayCallbackUrl() {
  const explicitUrl = process.env.NEXT_PUBLIC_IREMBO_PAY_CALLBACK_URL;

  if (explicitUrl) return explicitUrl;

  const base =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    API_BASE_URL;
  const cleanBase = base.replace(/\/+$/, '');

  if (cleanBase.endsWith('/api/v1')) {
    return `${cleanBase}/payments/webhook/irembopay`;
  }

  if (cleanBase.endsWith('/api')) {
    return `${cleanBase}/v1/payments/webhook/irembopay`;
  }

  return `${cleanBase}/api/v1/payments/webhook/irembopay`;
}

export function getIremboPayCallbackPayload() {
  const callbackUrl = getIremboPayCallbackUrl();

  return {
    callbackUrl,
    callback_url: callbackUrl,
    webhookUrl: callbackUrl,
    webhook_url: callbackUrl,
  };
}

function loadIremboPayScript(scriptUrl: string) {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('IremboPay is only available in the browser.'));
  }

  if (window.IremboPay?.initiate) {
    return Promise.resolve();
  }

  if (window.__iremboPayScriptPromise) {
    return window.__iremboPayScriptPromise;
  }

  window.__iremboPayScriptPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${scriptUrl}"]`
    );

    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(), { once: true });
      existingScript.addEventListener(
        'error',
        () => reject(new Error('Could not load IremboPay.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = scriptUrl;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load IremboPay.'));
    document.body.appendChild(script);
  });

  return window.__iremboPayScriptPromise;
}

const IREMBO_PAY_STYLE_ELEMENT_ID = 'murika-irembopay-style-overrides';
const IREMBO_PAY_STYLE_OVERRIDES = `
.irembopay-button-clicked {
  opacity: 1 !important;
}

.irembopay-primary-cta {
  color: #fff !important;
}
`;
let iremboPayStyleObserver: MutationObserver | null = null;

export function applyIremboPayStyleOverrides() {
  if (typeof document === 'undefined') return;

  if (!document.getElementById(IREMBO_PAY_STYLE_ELEMENT_ID)) {
    const style = document.createElement('style');
    style.id = IREMBO_PAY_STYLE_ELEMENT_ID;
    style.textContent = IREMBO_PAY_STYLE_OVERRIDES;
    document.head.appendChild(style);
  }

  const applyInlineOverrides = () => {
    document.querySelectorAll<HTMLElement>('.irembopay-button-clicked').forEach(element => {
      if (
        element.style.getPropertyValue('opacity') !== '1' ||
        element.style.getPropertyPriority('opacity') !== 'important'
      ) {
        element.style.setProperty('opacity', '1', 'important');
      }
    });

    document.querySelectorAll<HTMLElement>('.irembopay-primary-cta').forEach(element => {
      if (
        element.style.getPropertyValue('color') !== '#fff' ||
        element.style.getPropertyPriority('color') !== 'important'
      ) {
        element.style.setProperty('color', '#fff', 'important');
      }
    });
  };

  applyInlineOverrides();

  if (!iremboPayStyleObserver) {
    iremboPayStyleObserver = new MutationObserver(applyInlineOverrides);
    iremboPayStyleObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style'],
    });
  }
}

function watchIremboPaySuccess(onSuccess: () => void) {
  if (typeof document === 'undefined') return () => {};

  let completed = false;

  const detectSuccess = () => {
    if (completed) return;

    const text = document.body?.innerText || '';
    const hasSuccessMessage =
      /payment successful/i.test(text) || /payment has been successfully processed/i.test(text);

    if (!hasSuccessMessage) return;

    completed = true;
    observer.disconnect();
    onSuccess();
  };

  const observer = new MutationObserver(detectSuccess);
  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  window.setTimeout(detectSuccess, 0);
  window.setTimeout(detectSuccess, 500);

  return () => {
    completed = true;
    observer.disconnect();
  };
}

function closeIremboPayModal() {
  if (typeof window === 'undefined') return;

  window.setTimeout(() => {
    try {
      window.IremboPay?.closeModal?.();
    } catch {
      // The provider owns the modal; closing is best-effort after success.
    }

    const closeButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      button => {
        const label = `${button.getAttribute('aria-label') || ''} ${button.textContent || ''}`;

        return /close|×|x/i.test(label.trim());
      }
    );

    closeButton?.click();
  }, 200);
}

function findStringValueByKey(source: any, keys: string[], depth = 0): string {
  if (!source || depth > 5) return '';

  if (Array.isArray(source)) {
    for (const item of source) {
      const value = findStringValueByKey(item, keys, depth + 1);

      if (value) return value;
    }

    return '';
  }

  if (typeof source !== 'object') return '';

  for (const key of keys) {
    const value = source[key];

    if (typeof value === 'string' || typeof value === 'number') {
      return String(value);
    }
  }

  for (const value of Object.values(source)) {
    const nestedValue = findStringValueByKey(value, keys, depth + 1);

    if (nestedValue) return nestedValue;
  }

  return '';
}

export function getIremboInvoiceNumber(payment?: any) {
  return findStringValueByKey(payment, [
    'invoiceNumber',
    'invoice_number',
    'invoiceNo',
    'invoice_no',
    'invoice',
    'irembopayInvoiceNumber',
    'irembopay_invoice_number',
  ]);
}

export function getIremboPublicKey(payment?: any) {
  return (
    findStringValueByKey(payment, [
      'iremboPayPublicKey',
      'irembo_pay_public_key',
      'publicKey',
      'public_key',
    ]) || IREMBO_PAY_PUBLIC_KEY
  );
}

export async function openIremboPayWidget({
  invoiceNumber,
  publicKey,
  onSuccess,
  onError,
  onDebug,
}: OpenIremboPayWidgetOptions) {
  const resolvedPublicKey = publicKey || IREMBO_PAY_PUBLIC_KEY;

  if (!resolvedPublicKey) {
    throw new Error('IremboPay public key is not configured.');
  }

  if (!IREMBO_PAY_SCRIPT_URL) {
    throw new Error('IremboPay script URL is not configured.');
  }

  applyIremboPayStyleOverrides();
  await loadIremboPayScript(IREMBO_PAY_SCRIPT_URL);
  applyIremboPayStyleOverrides();

  if (!window.IremboPay?.initiate) {
    throw new Error('IremboPay did not load correctly.');
  }

  let successHandled = false;
  let stopWatchingSuccess = () => {};
  const handleSuccess = (response: any) => {
    if (successHandled) return;

    successHandled = true;
    stopWatchingSuccess();
    applyIremboPayStyleOverrides();
    onDebug?.('irembo widget success response', {
      invoiceNumber,
      response,
    });
    closeIremboPayModal();
    onSuccess(response);
  };
  stopWatchingSuccess = watchIremboPaySuccess(() =>
    handleSuccess({ source: 'dom-success-detector' })
  );

  window.IremboPay.initiate({
    publicKey: resolvedPublicKey,
    invoiceNumber,
    locale: window.IremboPay.locale?.EN,
    callback: (error, response) => {
      if (error) {
        onError(error);
        return;
      }

      handleSuccess(response);
    },
  });

  window.setTimeout(applyIremboPayStyleOverrides, 0);
  window.setTimeout(applyIremboPayStyleOverrides, 250);
  window.setTimeout(applyIremboPayStyleOverrides, 1000);
}

export default function IremboPayCheckout({
  active,
  invoiceNumber,
  publicKey,
  onSuccess,
  onError,
  onDebug,
}: IremboPayCheckoutProps) {
  useEffect(() => {
    if (!active || !invoiceNumber) return;

    void openIremboPayWidget({
      invoiceNumber,
      publicKey,
      onSuccess,
      onError,
      onDebug,
    });
  }, [active, invoiceNumber, publicKey, onDebug, onError, onSuccess]);

  return null;
}
