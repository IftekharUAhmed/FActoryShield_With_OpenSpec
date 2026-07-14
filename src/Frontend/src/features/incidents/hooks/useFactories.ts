import { useQuery } from '@tanstack/react-query';
import { http } from '@/services/http';

/**
 * Worker-facing cascading lookups for the Reporter wizard's Step 4 — Location.
 *
 * Each hook calls a sibling endpoint under /api/v1/lookups so the wizard can
 * render real, FK-safe dropdowns. The previous version used free-text inputs
 * that submitted non-UUID strings and surfaced as HTTP 400 on incident submit.
 *
 * All hooks degrade to a small seed-mirror fallback when the lookup endpoint
 * is unreachable (offline wizard or transient 5xx) so the UI keeps working
 * and the wizard does not block on a network blip.
 */

export interface FactoryOption {
  id: string;
  name: string;
  code: string;
}

export interface LineOption {
  id: string;
  name: string;
  code: string;
}

export interface AssetOption {
  id: string;
  lineId: string;
  name: string;
  code: string;
  locationText?: string | null;
}

export interface UserLookupOption {
  id: string;
  displayName: string;
  username: string;
}

/* --------------------------------------------------------------------------
 *  Seed-mirror fallback data.
 *
 *  These GUIDs mirror the rows inserted by `DatabaseSeeder.cs` and are only
 *  used as a best-effort fallback when the live lookup endpoint cannot be
 *  reached. The production picker always prefers the live response.
 * -------------------------------------------------------------------------- */
const FALLBACK_FACTORIES: readonly FactoryOption[] = [
  { id: '8a3d6f51-3e6b-4c12-9d77-000000000001', name: 'Main Plant — Dhaka',     code: 'DHK-01' },
  { id: '8a3d6f51-3e6b-4c12-9d77-000000000002', name: 'Plant 2 — Chittagong',   code: 'CTG-01' },
  { id: '8a3d6f51-3e6b-4c12-9d77-000000000003', name: 'Plant 3 — Gazipur',      code: 'GZP-01' },
];

/** Factory line lookup — `GET /api/v1/lookups/lines?factoryId=…`. */
const fallbackLinesByFactory = (factoryId: string): LineOption[] => {
  const all: Record<string, LineOption[]> = {
    '8a3d6f51-3e6b-4c12-9d77-000000000001': [
      { id: `${factoryId.slice(0, 8)}-L01-0001`, code: 'DHK-01-L01', name: 'Cutting Line 1' },
      { id: `${factoryId.slice(0, 8)}-L01-0002`, code: 'DHK-01-L02', name: 'Sewing Line 2' },
    ],
    '8a3d6f51-3e6b-4c12-9d77-000000000002': [
      { id: `${factoryId.slice(0, 8)}-L02-0001`, code: 'CTG-01-L01', name: 'Cutting Line 1' },
    ],
    '8a3d6f51-3e6b-4c12-9d77-000000000003': [
      { id: `${factoryId.slice(0, 8)}-L03-0001`, code: 'GZP-01-L01', name: 'Packing Line 1' },
    ],
  };
  return all[factoryId] ?? [];
};

/** Wire shapes returned by `GET /api/v1/lookups/*`. */
interface FactoryLookupDtoWire {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}
interface LineLookupDtoWire {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}
interface AssetLookupDtoWire {
  id: string;
  lineId: string;
  code: string;
  name: string;
  locationText?: string | null;
}
interface UserLookupDtoWire {
  id: string;
  displayName: string;
  username: string;
}

/* --------------------------------------------------------------------------
 *  Hook implementations.
 * -------------------------------------------------------------------------- */

/**
 * Factory list — used by the Location step's "Factory" dropdown and by the
 * Step 8 review summary.
 *
 * - `data` is always defined once the query settles.
 * - `isPending` is true while the API call is in flight.
 * - If the call fails, fallback factories are returned so the wizard keeps
 *   working in offline mode.
 */
export function useFactories() {
  return useQuery<FactoryOption[]>({
    queryKey: ['factories', 'list'],
    queryFn: async (): Promise<FactoryOption[]> => {
      try {
        const res = await http.get<FactoryLookupDtoWire[]>('/lookups/factories');
        const active = (res.data ?? []).filter((f) => f && f.isActive !== false);
        if (active.length === 0) return [...FALLBACK_FACTORIES];
        return active.map((f) => ({ id: f.id, name: f.name, code: f.code }));
      } catch {
        return [...FALLBACK_FACTORIES];
      }
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

/**
 * Cascading lines lookup for a given factory. Disabled until the parent
 * factory is selected.
 *
 * Returns an empty list (not undefined) when `factoryId` is missing — that
 * keeps the wizard's Select control stable across re-renders.
 */
export function useLines(factoryId: string | null | undefined) {
  const enabled = Boolean(factoryId && factoryId !== '');
  return useQuery<LineOption[]>({
    queryKey: ['lookups', 'lines', factoryId],
    enabled,
    queryFn: async (): Promise<LineOption[]> => {
      if (!enabled) return [];
      try {
        const res = await http.get<LineLookupDtoWire[]>('/lookups/lines', {
          params: { factoryId },
        });
        return (res.data ?? []).map((l) => ({
          id: l.id,
          name: l.name,
          code: l.code,
        }));
      } catch {
        return fallbackLinesByFactory(factoryId ?? '');
      }
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

/**
 * Cascading assets / machines lookup for a given line. Disabled until the
 * parent line is selected.
 */
export function useAssets(lineId: string | null | undefined) {
  const enabled = Boolean(lineId && lineId !== '');
  return useQuery<AssetOption[]>({
    queryKey: ['lookups', 'assets', lineId],
    enabled,
    queryFn: async (): Promise<AssetOption[]> => {
      if (!enabled) return [];
      try {
        const res = await http.get<AssetLookupDtoWire[]>('/lookups/assets', {
          params: { lineId },
        });
        return (res.data ?? []).map((a) => ({
          id: a.id,
          lineId: a.lineId,
          name: a.name,
          code: a.code,
          locationText: a.locationText ?? undefined,
        }));
      } catch {
        return [];
      }
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

/**
 * Active-user directory for the Reporter wizard's "report on behalf of"
 * picker (REP-08). Backed by `GET /api/v1/lookups/users`. Disabled until the
 * reporter flips the on-behalf-of toggle so the wizard doesn't pre-fetch a
 * list it may never need.
 */
export function useUserLookup(enabled: boolean) {
  return useQuery<UserLookupOption[]>({
    queryKey: ['lookups', 'users'],
    enabled,
    queryFn: async (): Promise<UserLookupOption[]> => {
      try {
        const res = await http.get<UserLookupDtoWire[]>('/lookups/users', {
          params: { take: 200 },
        });
        return (res.data ?? []).map((u) => ({
          id: u.id,
          displayName: u.displayName,
          username: u.username,
        }));
      } catch {
        return [];
      }
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
