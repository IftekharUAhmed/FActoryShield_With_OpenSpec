import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type PropsWithChildren,
} from 'react';
import { HubConnectionState } from '@microsoft/signalr';
import { useAppStore } from '@/store';
import {
  startNotificationsHub,
  type NotificationsHubHandle,
} from '@/services/signalr';
import type { NotificationPayload, NotificationSeverity } from '@/services/notifications';

/**
 * Owns the lifecycle of the SignalR notifications hub connection.
 *
 *  - Connects on login (token transition null → string).
 *  - Disconnects on logout (token transition string → null) and on unmount.
 *  - Pushes every server-pushed notification into the Zustand
 *    `notifications` slice so the bell badge + dropdown reflect it.
 *  - Also surfaces a transient toast per push so operators see the event
 *    regardless of whether they're looking at the bell.
 *
 * This provider is mounted once at the top of the authenticated app
 * tree (see AppShell) so the connection survives route changes.
 */
interface NotificationContextValue {
  /** True when the underlying SignalR connection is open. */
  isConnected: boolean;
}

const NotificationContext = createContext<NotificationContextValue>({
  isConnected: false,
});

export function useNotificationContext(): NotificationContextValue {
  return useContext(NotificationContext);
}

const SEVERITY_TO_TONE: Record<NotificationSeverity, 'info' | 'warning' | 'error'> = {
  Info: 'info',
  Important: 'warning',
  Critical: 'error',
};

export function NotificationProvider({ children }: PropsWithChildren) {
  const token = useAppStore((s) => s.auth.token);
  const connectionState = useAppStore((s) => s.notifications.connectionState);

  const pushNotification = useAppStore((s) => s.notifications.push);
  const pushToast = useAppStore((s) => s.ui.pushToast);

  // Connection handle is kept in a ref so we can stop it without re-rendering.
  const handleRef = useRef<NotificationsHubHandle | null>(null);
  // Mounted guard prevents late reconnect promises from calling store
  // actions after unmount.
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleIncoming = useCallback(
    (payload: NotificationPayload) => {
      if (!mountedRef.current) return;
      pushNotification(payload);
      pushToast({
        title: payload.title,
        description: payload.body,
        tone: SEVERITY_TO_TONE[payload.severity] ?? 'info',
      });
    },
    [pushNotification, pushToast],
  );

  useEffect(() => {
    // Tear down any prior connection when the token changes (login /
    // logout / token rotation).
    let cancelled = false;

    if (!token) {
      // Logout path.
      const previous = handleRef.current;
      handleRef.current = null;
      useAppStore.getState().notifications.setConnectionState('idle');
      useAppStore.getState().notifications.clear();
      if (previous) {
        void previous.stop();
      }
      return () => {
        cancelled = true;
      };
    }

    useAppStore.getState().notifications.setConnectionState('connecting');

    void (async () => {
      try {
        const handle = await startNotificationsHub(
          token,
          handleIncoming,
          (state) => {
            if (!mountedRef.current) return;
            useAppStore.getState().notifications.setConnectionState(
              state === HubConnectionState.Connected
                ? 'connected'
                : state === HubConnectionState.Reconnecting
                  ? 'reconnecting'
                  : state === HubConnectionState.Disconnected
                    ? 'disconnected'
                    : 'connecting',
            );
          },
        );
        if (cancelled || !mountedRef.current) {
          await handle.stop();
          return;
        }
        handleRef.current = handle;
      } catch (err) {
        if (cancelled || !mountedRef.current) return;
        useAppStore.getState().notifications.setConnectionState('disconnected');
        // Surface the failure as a toast so the operator sees it.
        useAppStore.getState().ui.pushToast({
          title: 'Live notifications unavailable',
          description:
            err instanceof Error
              ? err.message
              : 'Could not connect to the notifications hub.',
          tone: 'warning',
        });
      }
    })();

    return () => {
      cancelled = true;
      const previous = handleRef.current;
      handleRef.current = null;
      if (previous) {
        void previous.stop();
      }
    };
  }, [token, handleIncoming]);

  const value = useMemo<NotificationContextValue>(
    () => ({
      isConnected: connectionState === 'connected',
    }),
    [connectionState],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}