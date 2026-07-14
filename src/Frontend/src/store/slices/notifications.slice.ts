import type { StateCreator } from 'zustand';
import type { AppState } from '../index';
import type { NotificationPayload } from '@/services/notifications';

/**
 * Maximum number of notifications kept in the in-memory ring buffer.
 * The bell dropdown is capped at this many rows; older ones are evicted
 * FIFO so memory stays bounded for a long-lived Governance session.
 */
const MAX_NOTIFICATIONS = 50;

export interface NotificationItem extends NotificationPayload {
  /** True until the user opens the dropdown or explicitly marks it read. */
  unread: boolean;
}

export interface NotificationsSlice {
  notifications: {
    items: NotificationItem[];
    /** Connection state of the underlying SignalR hub. */
    connectionState:
      | 'idle'
      | 'connecting'
      | 'connected'
      | 'reconnecting'
      | 'disconnected';
    push: (payload: NotificationPayload) => void;
    markAllRead: () => void;
    clear: () => void;
    setConnectionState: (
      state:
        | 'idle'
        | 'connecting'
        | 'connected'
        | 'reconnecting'
        | 'disconnected',
    ) => void;
  };
}

export const createNotificationsSlice: StateCreator<AppState, [], [], NotificationsSlice> =
  (set) => ({
    notifications: {
      items: [],
      connectionState: 'idle',
      push: (payload) =>
        set((s) => {
          // De-dupe by id (server-supplied) so retries on reconnect don't
          // double-render the same row.
          if (s.notifications.items.some((n) => n.id === payload.id)) {
            return s;
          }
          const next: NotificationItem = { ...payload, unread: true };
          const items = [next, ...s.notifications.items].slice(0, MAX_NOTIFICATIONS);
          return { notifications: { ...s.notifications, items } };
        }),
      markAllRead: () =>
        set((s) => {
          if (!s.notifications.items.some((n) => n.unread)) return s;
          return {
            notifications: {
              ...s.notifications,
              items: s.notifications.items.map((n) =>
                n.unread ? { ...n, unread: false } : n,
              ),
            },
          };
        }),
      clear: () =>
        set((s) => ({ notifications: { ...s.notifications, items: [] } })),
      setConnectionState: (connectionState) =>
        set((s) => ({
          notifications: { ...s.notifications, connectionState },
        })),
    },
  });

export const selectUnreadCount = (s: AppState): number =>
  s.notifications.items.reduce((acc, n) => acc + (n.unread ? 1 : 0), 0);