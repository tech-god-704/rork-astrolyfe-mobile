/**
 * Live updates from PocketBase (server-sent events), with no extra dependency.
 *
 * When the Stripe webhook marks a customer paid, cancelled or past due, or the report
 * worker saves a report or portrait, PocketBase pushes the change down this connection
 * and the app updates within a second or two instead of waiting for the next launch.
 *
 * PocketBase only delivers events for records the signed-in user may read
 * (profiles: user_id = auth id; user_reports: user_email = auth email), so subscribing
 * to "collection/*" never leaks anyone else's data.
 *
 * Protocol: GET /api/realtime opens the stream and sends PB_CONNECT {clientId}; a POST
 * to /api/realtime with that clientId and the user's token sets the subscriptions.
 * React Native has no EventSource, so the stream is read through XMLHttpRequest's
 * incremental responseText (the same approach react-native-sse uses).
 *
 * The existing refresh-on-launch / foreground / pull-to-refresh paths stay in place;
 * this only makes changes arrive sooner while the app is open.
 */
import { pbConnectionInfo } from './pocketbase';

export interface RealtimeEvent {
  topic: string;
  action: 'create' | 'update' | 'delete' | string;
  record: Record<string, unknown>;
}

const MAX_BACKOFF_MS = 30000;

/** Open a live connection for these topics. Returns a function that closes it. */
export function subscribeRealtime(topics: string[], onEvent: (e: RealtimeEvent) => void): () => void {
  let xhr: XMLHttpRequest | null = null;
  let closed = false;
  let backoff = 1000;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleReconnect = () => {
    if (closed || retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, backoff);
    backoff = Math.min(backoff * 2, MAX_BACKOFF_MS);
  };

  const register = async (clientId: string) => {
    const { url, token } = pbConnectionInfo();
    if (!token) return;
    try {
      const res = await fetch(`${url}/api/realtime`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: token },
        body: JSON.stringify({ clientId, subscriptions: topics }),
      });
      if (res.ok) backoff = 1000;
      else xhr?.abort();
    } catch {
      xhr?.abort();
    }
  };

  const handleMessage = (event: string, data: string) => {
    let parsed: any;
    try {
      parsed = JSON.parse(data);
    } catch {
      return;
    }
    if (event === 'PB_CONNECT') {
      if (parsed?.clientId) void register(String(parsed.clientId));
      return;
    }
    if (parsed && parsed.record) {
      try {
        onEvent({ topic: event, action: String(parsed.action ?? ''), record: parsed.record });
      } catch {
        // a failing handler must not break the stream
      }
    }
  };

  function connect() {
    if (closed) return;
    const { url, token } = pbConnectionInfo();
    if (!token) {
      scheduleReconnect();
      return;
    }
    const req = new XMLHttpRequest();
    xhr = req;
    let seen = 0;
    let buffer = '';

    const consume = () => {
      const text = req.responseText || '';
      if (text.length <= seen) return;
      buffer += text.slice(seen);
      seen = text.length;
      // Messages end with a blank line.
      let idx: number;
      while ((idx = buffer.search(/\r?\n\r?\n/)) !== -1) {
        const raw = buffer.slice(0, idx);
        buffer = buffer.slice(idx).replace(/^\r?\n\r?\n/, '');
        let event = 'message';
        const data: string[] = [];
        for (const line of raw.split(/\r?\n/)) {
          if (line.startsWith('event:')) event = line.slice(6).trim();
          else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
        }
        if (data.length) handleMessage(event, data.join('\n'));
      }
    };

    req.onreadystatechange = () => {
      if (req.readyState === 3 || req.readyState === 4) consume();
      if (req.readyState === 4 && xhr === req) {
        // PocketBase closes idle connections after a few minutes; reconnect.
        xhr = null;
        scheduleReconnect();
      }
    };
    req.onerror = () => {
      if (xhr === req) {
        xhr = null;
        scheduleReconnect();
      }
    };
    req.open('GET', `${url}/api/realtime`, true);
    req.setRequestHeader('Accept', 'text/event-stream');
    req.setRequestHeader('Cache-Control', 'no-cache');
    req.send();
  }

  connect();

  return () => {
    closed = true;
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
    const req = xhr;
    xhr = null;
    req?.abort();
  };
}
