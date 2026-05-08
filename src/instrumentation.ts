/**
 * Runs when the Next.js server/edge runtime starts.
 * Disables all console logging in production.
 */
export async function register() {
  if (process.env.NODE_ENV === 'production') {
    const noop = () => {};
    console.log = noop;
    console.info = noop;
    console.warn = noop;
    console.debug = noop;
    console.error = noop;
  }
}
