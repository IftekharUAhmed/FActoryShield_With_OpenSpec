import type { StateCreator } from 'zustand';
import type { AppState } from '../index';

export interface OfflineDraft {
  id: string;
  payload: unknown;
  createdAt: string;
  payloadHash: string;
}

export interface OfflineSlice {
  offline: {
    isOnline: boolean;
    drafts: OfflineDraft[];
    addDraft: (draft: OfflineDraft) => void;
    removeDraft: (id: string) => void;
    setOnline: (online: boolean) => void;
  };
}

export const createOfflineSlice: StateCreator<AppState, [], [], OfflineSlice> = (set) => ({
  offline: {
    isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
    drafts: [],
    /**
     * Upsert by draft id so repeated auto-saves from the wizard don't
     * accumulate duplicate mirror rows. We keep the FIRST createdAt we see
     * for an id so the global offline counter and any banner reflects the
     * original creation moment.
     */
    addDraft: (draft) =>
      set((s) => {
        const existing = s.offline.drafts.find((d) => d.id === draft.id);
        const next = existing
          ? s.offline.drafts.map((d) =>
              d.id === draft.id ? { ...d, payload: draft.payload } : d,
            )
          : [...s.offline.drafts, draft];
        return { offline: { ...s.offline, drafts: next } };
      }),
    removeDraft: (id) =>
      set((s) => ({
        offline: { ...s.offline, drafts: s.offline.drafts.filter((d) => d.id !== id) },
      })),
    setOnline: (isOnline) =>
      set((s) => ({ offline: { ...s.offline, isOnline } })),
  },
});