import type { StateCreator } from 'zustand';
import type { AppState } from '../index';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface UiSlice {
  ui: {
    sidebarCollapsed: boolean;
    toggleSidebar: () => void;
    toasts: Toast[];
    pushToast: (t: Omit<Toast, 'id'>) => void;
    dismissToast: (id: string) => void;
  };
}

export const createUiSlice: StateCreator<AppState, [], [], UiSlice> = (set) => ({
  ui: {
    sidebarCollapsed: false,
    toggleSidebar: () =>
      set((s) => ({ ui: { ...s.ui, sidebarCollapsed: !s.ui.sidebarCollapsed } })),
    toasts: [],
    pushToast: (t) =>
      set((s) => ({
        ui: { ...s.ui, toasts: [...s.ui.toasts, { ...t, id: crypto.randomUUID() }] },
      })),
    dismissToast: (id) =>
      set((s) => ({
        ui: { ...s.ui, toasts: s.ui.toasts.filter((x) => x.id !== id) },
      })),
  },
});