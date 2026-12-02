/**
 * fetch() with a deadline.
 *
 * React Native's fetch has no timeout of its own: on a connection that accepts the
 * request and then goes quiet, a sign-in, save or delete spins until the OS gives up
 * (a minute or more). Every backend call goes through this so the person always gets
 * an answer or a clear error.
 */

export const DEFAULT_TIMEOUT_MS = 15000;

export async function timedFetch(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const outer = init.signal ?? undefined;
  let timedOut = false;

  const onOuterAbort = () => controller.abort();
  if (outer) {
    if (outer.aborted) controller.abort();
    else outer.addEventListener('abort', onOuterAbort);
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    if (timedOut) {
      throw new Error('The server took too long to respond. Check your connection and try again.');
    }
    throw e;
  } finally {
    clearTimeout(timer);
    if (outer) outer.removeEventListener('abort', onOuterAbort);
  }
}
