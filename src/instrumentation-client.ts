// Firebase Auth rejects with auth/network-request-failed when the SDK cannot
// reach Google's identity endpoints (offline, blocked network, bad clock).
// Nothing in this app consumes Firebase results, so surface it as a warning
// instead of an uncaught promise rejection that breaks error overlays.
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    const text =
      typeof reason === 'string'
        ? reason
        : `${reason?.code || ''} ${reason?.message || ''}`.trim();

    if (text.includes('auth/network-request-failed')) {
      event.preventDefault();
      console.warn('Firebase Auth network request failed; request ignored.', text);
    }
  });
}
