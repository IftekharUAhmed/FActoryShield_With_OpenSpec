/**
 * SignalR client bootstrap for the notifications hub (PRD §14).
 *
 *  - `startNotificationsHub(jwt, handlers)` opens a connection, registers the
 *    `notification.received` handler, and returns a stop function. The handler
 *    is invoked for every server push that carries the typed
 *    <see cref="NotificationPayload"/>.
 *  - The connection URL is derived from the configured API base URL so the
 *    client works against any environment without code changes.
 *  - Reconnect is handled by SignalR's built-in retry policy. We surface the
 *    state transitions so the UI can show a transient "reconnecting…" hint.
 *
 * Security: the JWT is passed as an access-token query string. This matches
 * the [Authorize] requirement on the hub — only authenticated principals can
 * negotiate and join the user / role groups. Anonymous connections are
 * rejected by the server.
 */
import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';

import { env } from './env';
import {
  NOTIFICATION_EVENT_NAME,
  type NotificationPayload,
} from './notifications';

export type NotificationHandler = (payload: NotificationPayload) => void;
export type ConnectionStateHandler = (state: HubConnectionState) => void;

export interface NotificationsHubHandle {
  /** Stops the connection and releases the handler reference. */
  stop(): Promise<void>;
  /** Current connection state — surfaces transient disconnects to the UI. */
  getState(): HubConnectionState;
}

/**
 * Resolve the hub URL from the configured API base.
 * - `/api/v1`  → `<origin>/hubs/notifications` (dev proxy)
 * - `https://api.example.com/api/v1` → `https://api.example.com/hubs/notifications`
 *
 * The hub path lives OUTSIDE the `/api/v1` prefix, so we strip that segment
 * to land on the API origin. Both relative and absolute bases are supported,
 * and a missing window (SSR / tests) gracefully falls back to the raw origin.
 */
function resolveHubUrl(): string {
  const base = env.apiBaseUrl.replace(/\/+$/, '');
  // Strip trailing `/api/v1` (any version number) to land on the API origin.
  const origin = base.replace(/\/api\/v\d+$/i, '');

  // SSR / Node test environments: there's no window to anchor on, so we emit
  // the raw resolved origin. Callers in those environments must inject an
  // absolute base explicitly.
  if (typeof window === 'undefined') {
    return `${origin}/hubs/notifications`;
  }

  // Absolute URL (e.g. https://api.example.com) — use as-is.
  const isAbsolute = /^https?:\/\//i.test(origin);
  if (isAbsolute) {
    return `${origin}/hubs/notifications`;
  }

  // Relative origin (e.g. "" after stripping, or "/" from a custom config).
  // Always anchor on the current window origin so we never emit a
  // double-slash URL like "//hubs/notifications" (which would be parsed
  // as a protocol-relative URL and 404 against the wrong host).
  const prefix = origin.startsWith('/') ? origin : `/${origin}`;
  return `${window.location.origin}${prefix}/hubs/notifications`.replace(
    /([^:]\/)\/+/g,
    '$1',
  );
}

/**
 * Open the notifications hub, register the typed `notification.received`
 * handler, and return a handle the caller can stop on logout.
 *
 * The handle is fully owned by the caller — multiple start() calls are not
 * deduped, by design: the auth slice will only call this when transitioning
 * from logged-out to logged-in.
 */
export async function startNotificationsHub(
  jwt: string,
  onNotification: NotificationHandler,
  onStateChange?: ConnectionStateHandler,
): Promise<NotificationsHubHandle> {
  if (!jwt) {
    throw new Error('startNotificationsHub requires an authenticated JWT.');
  }
  if (typeof onNotification !== 'function') {
    throw new Error('startNotificationsHub requires a notification handler.');
  }

  const url = resolveHubUrl();

  const connection = new HubConnectionBuilder()
    .withUrl(url, {
      // JWT in the access-token query string — server validates via [Authorize].
      accessTokenFactory: () => jwt,
    })
    .withAutomaticReconnect({
      // First retry 0 ms, then exponential backoff up to 30 s. SignalR stops
      // reconnecting after 8 attempts by default.
      nextRetryDelayInMilliseconds: (ctx) => {
        if (ctx.previousRetryCount === 0) return 0;
        return Math.min(30_000, 1_000 * 2 ** ctx.previousRetryCount);
      },
    })
    .configureLogging(env.isDev ? LogLevel.Information : LogLevel.Warning)
    .build();

  // Strongly-typed handler. SignalR gives us `unknown`; we narrow using the
  // payload shape so the rest of the app consumes a real contract.
  const wrapped = (raw: unknown) => {
    if (!raw || typeof raw !== 'object') return;
    const candidate = raw as Partial<NotificationPayload>;
    if (
      typeof candidate.id !== 'string' ||
      typeof candidate.kind !== 'string' ||
      typeof candidate.severity !== 'string' ||
      typeof candidate.title !== 'string' ||
      typeof candidate.body !== 'string' ||
      typeof candidate.occurredAtUtc !== 'string'
    ) {
      return;
    }
    onNotification(candidate as NotificationPayload);
  };
  connection.on(NOTIFICATION_EVENT_NAME, wrapped);

  if (onStateChange) {
    const onState = () => onStateChange(connection.state);
    connection.onclose(onState);
    connection.onreconnecting(onState);
    connection.onreconnected(onState);
  }

  await connection.start();

  if (onStateChange) onStateChange(connection.state);

  return {
    stop: async () => {
      try {
        connection.off(NOTIFICATION_EVENT_NAME, wrapped);
        if (connection.state !== HubConnectionState.Disconnected) {
          await connection.stop();
        }
      } finally {
        if (onStateChange) onStateChange(connection.state);
      }
    },
    getState: () => connection.state,
  };
}

/**
 * Backwards-compatible no-op exporter for call-sites that haven't been
 * migrated to the handle-based API yet. New code should use
 * <see cref="startNotificationsHub"/> directly.
 */
export function stopNotificationsHub(handle?: NotificationsHubHandle | null): Promise<void> {
  if (handle) {
    return handle.stop();
  }
  return Promise.resolve();
}
