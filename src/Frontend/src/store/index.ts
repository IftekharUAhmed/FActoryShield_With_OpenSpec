import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { createAuthSlice, type AuthSlice } from './slices/auth.slice';
import { createPersonaSlice, type PersonaSlice } from './slices/persona.slice';
import { createOfflineSlice, type OfflineSlice } from './slices/offline.slice';
import { createUiSlice, type UiSlice } from './slices/ui.slice';
import {
  createNotificationsSlice,
  type NotificationsSlice,
} from './slices/notifications.slice';

export type AppState = AuthSlice &
  PersonaSlice &
  OfflineSlice &
  UiSlice &
  NotificationsSlice;

export const useAppStore = create<AppState>()(
  devtools(
    (...a) => ({
      ...createAuthSlice(...a),
      ...createPersonaSlice(...a),
      ...createOfflineSlice(...a),
      ...createUiSlice(...a),
      ...createNotificationsSlice(...a),
    }),
    { name: 'factoryshield-store' },
  ),
);

// Re-export slice types for ergonomic imports.
export type { Persona, AuthUser } from './slices/auth.slice';
export type { OfflineDraft } from './slices/offline.slice';
export type { Toast } from './slices/ui.slice';
export {
  selectUnreadCount,
  type NotificationItem,
} from './slices/notifications.slice';
export {
  ALLOWED_INCIDENT_TABS,
  INCIDENT_TABS,
  selectAllowedIncidentTabs,
  type IncidentTab,
} from './slices/persona.slice';