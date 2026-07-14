import type { StateCreator } from 'zustand';
import type { AppState } from '../index';
import type { Persona } from './auth.slice';

/**
 * Per FRONTEND_ARCHITECTURE.md §3.3.2 / §8.4 — the canonical list of
 * incident detail tab keys. The persona slice owns the allow-list per
 * persona so the IncidentDetailLayout can filter its <TabBar/> at render
 * time without leaking denied routes into the DOM.
 */
export const INCIDENT_TABS = [
  'overview',
  'timeline',
  'investigation',
  'rca',
  'capa',
  'attachments',
  'comments',
  'dispute',
  'history',
  'audit',
  'linked',
  'resolution-progress',
  'escalation',
] as const;

export type IncidentTab = (typeof INCIDENT_TABS)[number];

/**
 * Personas authorized to view each incident detail tab.
 *
 * RBAC contract:
 *   - Per APPROVER.md §6 + PRD §8.2 APR-04, the Approver MUST be able to
 *     inspect the Reporter-submitted evidence (photos, documents, videos)
 *     to make an informed decision. The Attachments tab is therefore
 *     included for Approver in a strictly READ-ONLY presentation.
 *   - The Approver persona remains BLOCKED from internal resolver tabs:
 *     Investigation, Root Cause, CAPA, Audit, Linked, Resolution Progress,
 *     and Escalation. The blocked paths render the verbatim block card.
 *   - This object is consumed by the IncidentDetailLayout tab filter AND
 *     by the <RoleGuard> wrappers on the per-tab routes.
 */
export const ALLOWED_INCIDENT_TABS: Record<Persona, ReadonlySet<IncidentTab>> = {
  Reporter: new Set<IncidentTab>([
    'overview',
    'timeline',
    'attachments',
    'comments',
    'dispute',
  ]),
  Approver: new Set<IncidentTab>([
    'overview',
    'timeline',
    'attachments',
    'comments',
    'dispute',
    'history',
  ]),
  Resolver: new Set<IncidentTab>([
    'overview',
    'timeline',
    'investigation',
    'rca',
    'capa',
    'attachments',
    'comments',
    'dispute',
    'history',
    'resolution-progress',
    'escalation',
  ]),
  MonitoringGovernance: new Set<IncidentTab>([
    'overview',
    'timeline',
    'investigation',
    'rca',
    'capa',
    'attachments',
    'comments',
    'dispute',
    'history',
    'audit',
    'linked',
    'resolution-progress',
    'escalation',
  ]),
  SystemAdmin: new Set<IncidentTab>([
    'overview',
    'timeline',
    'comments',
    'dispute',
    'history',
    'audit',
    'linked',
  ]),
  Administrator: new Set<IncidentTab>(INCIDENT_TABS),
  System: new Set<IncidentTab>(['overview']),
};

/**
 * Selector — returns the set of allowed tabs for the active persona.
 * Returns an empty set when no persona is active so that consuming
 * components can short-circuit without null-checks.
 */
export function selectAllowedIncidentTabs(persona: Persona | null): ReadonlySet<IncidentTab> {
  if (!persona) return new Set<IncidentTab>();
  return ALLOWED_INCIDENT_TABS[persona] ?? new Set<IncidentTab>();
}

export interface PersonaSlice {
  persona: {
    active: Persona | null;
    setActive: (p: Persona | null) => void;
  };
}

export const createPersonaSlice: StateCreator<AppState, [], [], PersonaSlice> = (set) => ({
  persona: {
    active: null,
    setActive: (p) =>
      set((s) => ({
        persona: { ...s.persona, active: p },
      })),
  },
});
