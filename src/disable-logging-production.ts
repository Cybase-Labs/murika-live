/**
 * Disable all console logging in production (client-side).
 * Import this first in the root layout so it runs before any other app code.
 */
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'production') {
  const noop = () => {};
  console.log = noop;
  console.info = noop;
  console.warn = noop;
  console.debug = noop;
  console.error = noop;
}
